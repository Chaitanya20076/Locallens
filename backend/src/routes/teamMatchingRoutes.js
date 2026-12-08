import express from "express";
import admin, { auth, db } from "../config/firebase.js";

const router = express.Router();

const SEARCHES = "connectionSearches";
const MATCHES = "connectionMatches";
const USERS = "users";


const SARVAM_API_KEY = process.env.SARVAM_API_KEY;
const SARVAM_MODEL = process.env.SARVAM_MODEL || "sarvam-105b";
const SARVAM_URL =
  process.env.SARVAM_CHAT_URL ||
  "https://api.sarvam.ai/v1/chat/completions";

const MIN_SCORE = Number(process.env.MATCHING_MIN_SCORE || 45);
const MAX_CANDIDATES = 30;
const VALID_TYPES = ["teammate", "event-buddy"];

/*
 * Sarvam tuning (all optional environment variables).
 *
 * sarvam-105b is a reasoning model: reasoning is ON by default and reasoning
 * tokens are billed against max_tokens. A small max_tokens therefore lets the
 * model "think" until the budget runs out and leaves empty or truncated JSON.
 * We use a low reasoning effort and a roomier token budget by default.
 *
 *   SARVAM_REASONING_EFFORT : low (default) | medium | high | off
 *   SARVAM_MAX_TOKENS       : default 4096
 *   SARVAM_TIMEOUT_MS       : default 60000
 *   SARVAM_JSON_MODE        : "false" disables response_format (default on)
 *   SARVAM_DEBUG_LOGS       : "true" logs a short excerpt of model output
 */
function parseReasoningEffort(raw) {
  if (raw === undefined) return "low";

  const value = String(raw).trim().toLowerCase();

  if (["off", "none", "null", "disabled", "false"].includes(value)) return null;
  if (value === "" || value === "default") return undefined;

  return value;
}

const SARVAM_REASONING_EFFORT = parseReasoningEffort(
  process.env.SARVAM_REASONING_EFFORT
);

const SARVAM_MAX_TOKENS =
  Number(process.env.SARVAM_MAX_TOKENS) > 0
    ? Number(process.env.SARVAM_MAX_TOKENS)
    : 4096;

const SARVAM_TIMEOUT_MS =
  Number(process.env.SARVAM_TIMEOUT_MS) > 0
    ? Number(process.env.SARVAM_TIMEOUT_MS)
    : 60000;

const SARVAM_JSON_MODE =
  String(process.env.SARVAM_JSON_MODE || "true").toLowerCase() !== "false";

const SARVAM_DEBUG_LOGS =
  String(process.env.SARVAM_DEBUG_LOGS || "false").toLowerCase() === "true";

const MAX_MATCHING_ATTEMPTS = 2;
const MIN_REASON_LENGTH = 15;

/* ==========================================
   AUTHENTICATION
========================================== */

async function verifyFirebaseUser(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const tokenMatch = header.match(/^Bearer\s+(.+)$/i);

    if (!tokenMatch) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is required.",
      });
    }

    const decoded = await auth.verifyIdToken(tokenMatch[1]);

    req.user = {
      uid: decoded.uid,
      email: decoded.email || null,
    };

    next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
}

/* ==========================================
   HELPERS
========================================== */

function cleanString(value, max = 500) {
  return typeof value === "string"
    ? value.trim().slice(0, max)
    : "";
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function timestampMillis(value) {
  if (value?.toMillis) return value.toMillis();

  const result = new Date(value || 0).getTime();
  return Number.isNaN(result) ? 0 : result;
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/* ==========================================
   PROFILE EXTRACTION
========================================== */

/**
 * Turns the many shapes a "list" field can take in Firestore into a clean
 * array of strings:
 *   ["React", "Node.js"]                 -> as is
 *   "React, Node.js; Python"             -> split on , ; | and new lines
 *   [{ name: "React" }, { label: "JS" }] -> uses name / label / title / skill
 *   { React: true, Python: true }        -> keys whose value is true
 *   { frontend: ["React"], backend: [] } -> grouped lists are flattened
 */
function toStringList(value, max = 20, itemMax = 80) {
  const collected = [];

  const collect = (input, depth = 0) => {
    if (input === null || input === undefined || depth > 3) return;

    if (typeof input === "string") {
      input.split(/[,;\n|]+/).forEach((part) => {
        const text = cleanString(part, itemMax);
        if (text) collected.push(text);
      });
      return;
    }

    if (Array.isArray(input)) {
      input.forEach((item) => collect(item, depth + 1));
      return;
    }

    if (isPlainObject(input)) {
      const named =
        input.name ?? input.label ?? input.title ?? input.skill ?? input.value;

      if (typeof named === "string") {
        collect(named, depth + 1);
        return;
      }

      for (const [key, flag] of Object.entries(input)) {
        if (flag === true) {
          collect(key, depth + 1);
        } else if (Array.isArray(flag) || isPlainObject(flag)) {
          collect(flag, depth + 1);
        }
      }
    }
  };

  collect(value);

  const seen = new Set();
  const unique = [];

  for (const item of collected) {
    const key = item.toLowerCase();
    if (seen.has(key)) continue;

    seen.add(key);
    unique.push(item);

    if (unique.length >= max) break;
  }

  return unique;
}

// Nested objects some apps use to group profile fields.
const NESTED_PROFILE_KEYS = ["profile", "profileData", "personalInfo", "details"];

// Field names under which a user's skills may be stored.
const SKILL_FIELD_KEYS = [
  "skills", "technicalSkills", "technical_skills", "techStack", "tech_stack",
  "skillSet", "skillset", "coreSkills", "topSkills", "expertise",
  "technologies", "tools", "frameworks", "programmingLanguages",
];

const BIO_FIELD_KEYS = [
  "bio", "about", "aboutMe", "description", "headline", "summary",
];

/**
 * Read-only view of a Firestore profile: values from nested profile objects
 * are merged underneath the top-level fields (top-level wins). Nothing is ever
 * written back to Firestore.
 */
function flattenProfile(profile) {
  const source = isPlainObject(profile) ? profile : {};
  let merged = {};

  for (const key of NESTED_PROFILE_KEYS) {
    if (isPlainObject(source[key])) {
      merged = { ...merged, ...source[key] };
    }
  }

  return { ...merged, ...source };
}

function firstString(source, keys, max) {
  for (const key of keys) {
    const value = source[key];

    if (typeof value === "string" && value.trim()) {
      return cleanString(value, max);
    }

    if (typeof value === "number" && Number.isFinite(value)) {
      return cleanString(String(value), max);
    }
  }

  return "";
}

function unionList(source, keys, max, itemMax) {
  return toStringList(
    keys.map((key) => source[key]).filter((value) => value !== undefined),
    max,
    itemMax
  );
}

const PROFILE_SKILL_TERMS = [
  "JavaScript", "TypeScript", "React.js", "React", "Next.js", "Vue.js",
  "HTML", "CSS", "Tailwind CSS", "Node.js", "Express.js", "Python", "Java",
  "C++", "Firebase", "Firestore", "MongoDB", "MySQL", "PostgreSQL",
  "REST APIs", "REST API", "FastAPI", "Django", "Flask",
  "AI/ML", "Machine Learning", "Deep Learning", "LLM APIs",
  "API Integration", "UI/UX", "Figma", "Git", "GitHub",
  "Docker", "AWS", "Cloud", "Data Structures", "DSA",
];

// Whole-term matching, so "Java" does not match "JavaScript" and "Git" does
// not match "GitHub".
const PROFILE_SKILL_PATTERNS = PROFILE_SKILL_TERMS.map((term) => ({
  term,
  regex: new RegExp(
    `(?<![A-Za-z0-9+#])${escapeRegExp(term)}(?![A-Za-z0-9+#])`,
    "i"
  ),
}));

function inferSkillsFromText(text) {
  if (!text) return [];

  const matched = PROFILE_SKILL_PATTERNS
    .filter(({ regex }) => regex.test(text))
    .map(({ term }) => term);

  // "React" is redundant when "React.js" matched, "REST API" when "REST APIs".
  return matched.filter(
    (term) =>
      !matched.some(
        (other) =>
          other !== term &&
          other.length > term.length &&
          other.toLowerCase().startsWith(term.toLowerCase())
      )
  );
}

function extractSkillsFromProfile(profile = {}) {
  const source = flattenProfile(profile);

  const explicitSkills = unionList(source, SKILL_FIELD_KEYS, 40, 60);

  const bioText = BIO_FIELD_KEYS
    .map((key) => (typeof source[key] === "string" ? source[key] : ""))
    .filter(Boolean)
    .join(" ")
    .slice(0, 3000);

  return toStringList(
    [...explicitSkills, ...inferSkillsFromText(bioText)],
    40,
    60
  );
}

function safeProfile(uid, profile = {}) {
  const source = flattenProfile(profile);

  return {
    uid,
    name:
      firstString(source, ["name", "displayName", "fullName"], 80) ||
      "LocalLens member",
    photoURL: firstString(
      source,
      ["photoURL", "photoUrl", "avatar", "profileImage", "profilePicture"],
      1000
    ),
    bio: firstString(source, BIO_FIELD_KEYS, 1000),
    skills: extractSkillsFromProfile(profile),
    interests: unionList(source, ["interests", "hobbies"], 30, 80),
    college: firstString(
      source,
      ["college", "collegeName", "institution", "university"],
      120
    ),
    course: firstString(source, ["course", "branch", "department"], 100),
    year: firstString(source, ["year", "studyYear", "academicYear"], 50),
    preferredRoles: unionList(
      source,
      ["preferredRoles", "roles", "preferredRole", "role"],
      20,
      80
    ),
  };
}

/**
 * Field availability only: which top-level field NAMES exist on the Firestore
 * profile document and how many values were extracted. Never logs the values.
 */
function describeProfileAvailability(rawProfile, exists, profile) {
  return {
    documentFound: exists,
    fieldNames: isPlainObject(rawProfile)
      ? Object.keys(rawProfile).slice(0, 50)
      : [],
    skillsExtracted: profile.skills.length,
    interestsExtracted: profile.interests.length,
    rolesExtracted: profile.preferredRoles.length,
    bioLength: profile.bio.length,
  };
}

/** Profile fields that are useful to the model; no uid, name or photo. */
function profileForAi(profile, bioMax = 500) {
  const result = {
    skills: profile.skills,
    interests: profile.interests,
    preferredRoles: profile.preferredRoles,
    bio: cleanString(profile.bio, bioMax),
    college: profile.college,
    course: profile.course,
    year: profile.year,
  };

  for (const [key, value] of Object.entries(result)) {
    if (!value || (Array.isArray(value) && !value.length)) {
      delete result[key];
    }
  }

  return result;
}

function getEventSnapshot(body) {
  const event = body.eventSnapshot || {};

  return {
    id: cleanString(body.eventId, 150),
    source: cleanString(body.eventSource, 80),
    title: cleanString(body.eventTitle, 250),
    category: cleanString(
      body.eventCategory || event.category,
      80
    ),
    date: event.date || null,
    location: cleanString(event.location, 250),
    eventUrl: cleanString(event.eventUrl, 1000),
    image: cleanString(event.image, 1000),
  };
}

function stableMatchId(searchIdA, searchIdB) {
  const ids = [searchIdA, searchIdB].sort();

  return Buffer.from(`${ids[0]}__${ids[1]}`)
    .toString("base64url");
}

function getMatchStatus(match, uid) {
  if (match.status === "declined") return "declined";
  if (match.status === "connected") return "connected";

  const acceptedBy = Array.isArray(match.acceptedBy)
    ? match.acceptedBy
    : [];

  return acceptedBy.includes(uid)
    ? "accepted_by_you"
    : "pending";
}

/**
 * Returns the explanation written for THIS user.
 * Falls back to the legacy single `aiReason` only for old match documents
 * that have no `reasonsByUser` map at all, so one user never sees the
 * other user's perspective.
 */
function getReasonForUser(match, uid) {
  const byUser = match.reasonsByUser;

  if (byUser && typeof byUser === "object") {
    const personal = byUser[uid];
    return typeof personal === "string" ? personal.trim() : "";
  }

  return typeof match.aiReason === "string" ? match.aiReason.trim() : "";
}

/* ==========================================
   SARVAM ERRORS
========================================== */

/**
 * fatal  = retrying cannot help (missing key, rejected key, bad request).
 * status = HTTP status the LocalLens API will answer with.
 */
function sarvamError(message, { status = 502, fatal = false, code = "sarvam_error" } = {}) {
  const error = new Error(message);
  error.status = status;
  error.fatal = fatal;
  error.code = code;
  return error;
}

/* ==========================================
   SARVAM JSON PARSER
========================================== */

function tryParseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    try {
      // Tolerate trailing commas, a common LLM slip.
      return JSON.parse(text.replace(/,\s*([}\]])/g, "$1"));
    } catch {
      return undefined;
    }
  }
}

/** Returns the balanced {...} or [...] block starting at `start`, or null. */
function findBalancedJson(text, start) {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < text.length; i++) {
    const ch = text[i];

    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "{" || ch === "[") {
      depth++;
    } else if (ch === "}" || ch === "]") {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }

  return null;
}

/**
 * Parses the model's text into JSON. Handles reasoning blocks
 * (<think>...</think>), Markdown code fences and prose around the JSON.
 * Throws a SarvamOutputError-style error (retryable) when nothing parses.
 */
function parseModelJson(content) {
  if (typeof content !== "string" || !content.trim()) {
    throw sarvamError("Sarvam returned an empty response.", {
      code: "empty_content",
    });
  }

  let text = content.replace(/<think>[\s\S]*?<\/think>/gi, "");

  // Some reasoning models omit the opening tag and only emit </think>.
  const lastClose = text.toLowerCase().lastIndexOf("</think>");
  if (lastClose !== -1) text = text.slice(lastClose + "</think>".length);

  if (/<think>/i.test(text)) {
    throw sarvamError(
      "Sarvam output ended inside its reasoning block (no answer produced).",
      { code: "unclosed_reasoning" }
    );
  }

  text = text.trim();

  const candidates = [text];

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]?.trim()) candidates.push(fenced[1].trim());

  // Every balanced top-level JSON block in the text.
  let cursor = 0;
  let blocks = 0;

  while (cursor < text.length && blocks < 10) {
    const rest = text.slice(cursor);
    const offset = rest.search(/[{[]/);
    if (offset === -1) break;

    const start = cursor + offset;
    const block = findBalancedJson(text, start);

    if (!block) break; // unterminated: truncated output
    candidates.push(block);
    cursor = start + block.length;
    blocks++;
  }

  const parsed = [];

  for (const candidate of candidates) {
    const value = tryParseJson(candidate);

    if (value !== undefined && value !== null && typeof value === "object") {
      parsed.push(value);
    }
  }

  if (!parsed.length) {
    throw sarvamError("Sarvam returned invalid or truncated JSON.", {
      code: "invalid_json",
    });
  }

  // Prefer the block that actually carries a matches array.
  return (
    parsed.find((value) => isPlainObject(value) && Array.isArray(value.matches)) ||
    parsed[0]
  );
}

/* ==========================================
   SARVAM API REQUEST
========================================== */

// Optional request fields the API rejected with HTTP 400 (learned at runtime).
const unsupportedSarvamParams = new Set();

function describeUsage(usage) {
  if (!isPlainObject(usage)) return undefined;

  return {
    prompt: usage.prompt_tokens,
    completion: usage.completion_tokens,
    total: usage.total_tokens,
  };
}

/** Normalises message.content (string, parts array or object) to a string. */
function contentToString(content) {
  if (typeof content === "string") return content;

  if (Array.isArray(content)) {
    return content
      .map((part) =>
        typeof part === "string"
          ? part
          : typeof part?.text === "string"
            ? part.text
            : ""
      )
      .join("");
  }

  if (content && typeof content === "object") {
    return JSON.stringify(content);
  }

  return "";
}

/**
 * Sends one chat completion request and returns the model's text.
 * Never logs the API key, the prompt or (unless SARVAM_DEBUG_LOGS=true) the
 * model output, because both contain user-provided text.
 */
async function callSarvam(
  messages,
  {
    maxTokens = SARVAM_MAX_TOKENS,
    reasoningEffort = SARVAM_REASONING_EFFORT,
  } = {}
) {
  if (!SARVAM_API_KEY) {
    throw sarvamError("SARVAM_API_KEY is missing. Add it to backend .env.", {
      status: 503,
      fatal: true,
      code: "missing_api_key",
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SARVAM_TIMEOUT_MS);
  const startedAt = Date.now();

  try {
    let response;
    let data;

    // Up to 3 passes: the first, plus one pass per optional parameter the API
    // rejects (response_format / reasoning_effort).
    for (let pass = 0; pass < 3; pass++) {
      const body = {
        model: SARVAM_MODEL,
        messages,
        temperature: 0.1,
        max_tokens: maxTokens,
      };

      if (SARVAM_JSON_MODE && !unsupportedSarvamParams.has("response_format")) {
        body.response_format = { type: "json_object" };
      }

      if (
        reasoningEffort !== undefined &&
        !unsupportedSarvamParams.has("reasoning_effort")
      ) {
        body.reasoning_effort = reasoningEffort;
      }

      response = await fetch(SARVAM_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-subscription-key": SARVAM_API_KEY,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      const raw = await response.text();

      try {
        data = JSON.parse(raw);
      } catch {
        console.error(
          `[LocalLens][Sarvam] Unreadable response body. HTTP ${response.status}, ${raw.length} chars.`
        );

        throw sarvamError(
          `Sarvam returned an unreadable response (HTTP ${response.status}).`,
          { code: "unreadable_response" }
        );
      }

      const apiMessage = cleanString(
        data?.error?.message || data?.message || "",
        300
      );

      if (response.status === 400) {
        const rejected = ["response_format", "reasoning_effort"].find(
          (name) =>
            apiMessage.toLowerCase().includes(name) &&
            !unsupportedSarvamParams.has(name)
        );

        if (rejected) {
          console.warn(
            `[LocalLens][Sarvam] API rejected "${rejected}"; continuing without it.`
          );
          unsupportedSarvamParams.add(rejected);
          continue;
        }
      }

      break;
    }

    const elapsedMs = Date.now() - startedAt;
    const choice = data?.choices?.[0];

    console.log(
      `[LocalLens][Sarvam] HTTP ${response.status} in ${elapsedMs}ms`,
      {
        finishReason: choice?.finish_reason,
        usage: describeUsage(data?.usage),
      }
    );

    if (!response.ok) {
      const apiMessage = cleanString(
        data?.error?.message || data?.message || "",
        300
      );

      const authFailure = [401, 403].includes(response.status);
      const badRequest = [400, 404, 422].includes(response.status);

      throw sarvamError(
        authFailure
          ? "Sarvam rejected the API key (check SARVAM_API_KEY on Render)."
          : apiMessage || `Sarvam API failed with HTTP ${response.status}.`,
        {
          status: response.status === 429 ? 503 : 502,
          fatal: authFailure || badRequest,
          code: authFailure
            ? "auth_failed"
            : badRequest
              ? "bad_request"
              : "http_retryable",
        }
      );
    }

    if (choice?.finish_reason === "length") {
      throw sarvamError(
        "Sarvam stopped at the max_tokens limit before finishing its answer (reasoning tokens count toward the limit).",
        { code: "truncated" }
      );
    }

    const content = contentToString(choice?.message?.content);

    if (!content.trim()) {
      throw sarvamError(
        `Sarvam response had no message content (finish_reason: ${choice?.finish_reason ?? "unknown"}).`,
        { code: "empty_content" }
      );
    }

    console.log(
      `[LocalLens][Sarvam] Model content received: ${content.length} chars.`
    );

    if (SARVAM_DEBUG_LOGS) {
      console.log(
        "[LocalLens][Sarvam] DEBUG content excerpt:",
        content.slice(0, 1500)
      );
    }

    return content;
  } catch (error) {
    if (error.name === "AbortError") {
      throw sarvamError("Sarvam request timed out.", {
        status: 504,
        code: "timeout",
      });
    }

    if (error instanceof TypeError) {
      // fetch() network failure.
      throw sarvamError(`Could not reach Sarvam: ${error.message}`, {
        code: "network_error",
      });
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

/* ==========================================
   CANDIDATE REFERENCES
========================================== */

/**
 * Sarvam never sees Firestore IDs. Each candidate gets a short temporary
 * reference (CANDIDATE_1, CANDIDATE_2, ...) and only this backend can map it
 * back to the real search document ID. The mapping lives only for the
 * duration of one matching run.
 */
function buildCandidateReferences(candidateProfiles) {
  const refToSearchId = new Map();

  const aiCandidates = candidateProfiles.map((candidate, index) => {
    const candidateRef = `CANDIDATE_${index + 1}`;
    refToSearchId.set(candidateRef, candidate.searchId);

    return {
      candidateRef,
      requirements: cleanString(candidate.requirements, 1200),
      profile: profileForAi(candidate.profile),
    };
  });

  return { refToSearchId, aiCandidates };
}

/* ==========================================
   PROMPTS
========================================== */

const OUTPUT_EXAMPLE =
  '{"matches":[{"candidateRef":"CANDIDATE_1","score":90,"reasonForCurrentUser":"Explanation for the current user.","reasonForCandidate":"Explanation for the candidate.","sharedSkills":["React.js","Node.js"]}]}';

function buildSystemPrompt(minScore) {
  return `You are LocalLens, an AI teammate and event-buddy matching engine.

Evaluate the current user against EVERY supplied candidate and return only the candidates that genuinely qualify.

Teammate matching:
- Reward complementary skills. Users do not need identical skills.
- Recognise pairings such as frontend + backend, React + Node.js and Python + AI/ML when the requirements support them.
- Weigh experience, preferred roles, stated requirements, project goals, and whether each person is looking for what the other offers.
- Never invent skills or experience.

Event-buddy matching:
- Weigh shared interests, event goals, expectations and relevant experience.
- Reward genuinely compatible interests.

Rules:
- Score from 0 to 100. Omit any candidate scoring below ${minScore}.
- Guide: 85-100 strong mutual fit, 65-84 good fit, ${minScore}-64 partial fit.
- reasonForCurrentUser is written to the current user (say "you"). reasonForCandidate is written to the candidate (say "you" for the candidate and "the other person" for the current user). Each is 1-2 sentences citing specific evidence from the supplied data.
- sharedSkills lists the key skills, technologies or interests behind the match, only if they appear in the supplied data.
- Copy candidateRef exactly as supplied. Never create, change or guess a candidateRef.
- Never return the input data.

Reply with ONLY this JSON, with no markdown, commentary or extra keys:
${OUTPUT_EXAMPLE}
If no candidate qualifies, reply exactly: {"matches":[]}`;
}

function buildCurrentUserForAi(currentSearch) {
  return {
    searchType: currentSearch.searchType,
    event: {
      title: cleanString(currentSearch.eventTitle, 250),
      category: cleanString(currentSearch.eventCategory, 80),
    },
    requirements: cleanString(currentSearch.requirements, 1200),
    profile: profileForAi(currentSearch.profile || {}),
  };
}

function buildPrimaryMessages(currentUser, aiCandidates, minScore) {
  const refs = aiCandidates.map((candidate) => candidate.candidateRef);

  return [
    { role: "system", content: buildSystemPrompt(minScore) },
    {
      role: "user",
      content:
        `Evaluate the current user against every candidate.\n\n` +
        `CURRENT_USER:\n${JSON.stringify(currentUser)}\n\n` +
        `CANDIDATES:\n${JSON.stringify(aiCandidates)}\n\n` +
        `Valid candidateRef values: ${refs.join(", ")}.\n` +
        `Respond now with ONLY the {"matches":[...]} JSON object from your instructions. ` +
        `Do not repeat or summarise CURRENT_USER or CANDIDATES.`,
    },
  ];
}

function buildCorrectiveMessages(currentUser, aiCandidates, minScore, previousProblem) {
  const refs = aiCandidates.map((candidate) => candidate.candidateRef);

  const compact = (entry) => ({
    ...(entry.candidateRef ? { candidateRef: entry.candidateRef } : {}),
    ...(entry.searchType ? { searchType: entry.searchType } : {}),
    requirements: entry.requirements,
    skills: entry.profile?.skills,
    preferredRoles: entry.profile?.preferredRoles,
    interests: entry.profile?.interests,
  });

  return [
    {
      role: "system",
      content:
        `You are a matching evaluator. Output ONLY JSON, nothing else. Never repeat the input data. ` +
        `Schema: ${OUTPUT_EXAMPLE} ` +
        `Copy candidateRef exactly from the supplied list.`,
    },
    {
      role: "user",
      content:
        `Your previous reply was rejected because ${previousProblem}.\n` +
        `Do NOT repeat the input. Evaluate CURRENT_USER against each candidate and return the matches JSON.\n\n` +
        `CURRENT_USER:\n${JSON.stringify(compact(currentUser))}\n\n` +
        `CANDIDATES:\n${JSON.stringify(aiCandidates.map(compact))}\n\n` +
        `Allowed candidateRef values: ${refs.join(", ")}.\n` +
        `Score 0-100 and include only scores >= ${minScore}. ` +
        `reasonForCurrentUser is addressed to the current user; reasonForCandidate is addressed to the candidate. ` +
        `If none qualify, return {"matches":[]}.`,
    },
  ];
}

/* ==========================================
   RESPONSE VALIDATION
========================================== */

const ECHO_KEYS = [
  "currentUser", "currentSearch", "candidates", "allowedCandidateRefs",
  "minimumScore", "requirements", "profile",
];

/** True when the model handed back the input payload instead of matches. */
function looksLikeEchoedInput(parsed) {
  return (
    isPlainObject(parsed) &&
    !Array.isArray(parsed.matches) &&
    ECHO_KEYS.some((key) => key in parsed)
  );
}

const WRAPPER_KEYS = ["result", "data", "output", "response"];

/**
 * Finds the matches array: {"matches": [...]}, a bare non-empty array of
 * objects that each carry candidateRef, or one level of common wrapper
 * ({"result": {...}}, or JSON inside a string).
 */
function extractMatchesArray(parsed, depth = 0) {
  if (parsed === null || parsed === undefined || depth > 3) return null;

  if (Array.isArray(parsed)) {
    return parsed.length > 0 &&
      parsed.every((item) => isPlainObject(item) && "candidateRef" in item)
      ? parsed
      : null;
  }

  if (!isPlainObject(parsed)) return null;

  if (Array.isArray(parsed.matches)) return parsed.matches;

  for (const key of WRAPPER_KEYS) {
    let value = parsed[key];

    if (typeof value === "string") {
      try {
        value = parseModelJson(value);
      } catch {
        continue;
      }
    }

    const found = extractMatchesArray(value, depth + 1);
    if (found) return found;
  }

  return null;
}

function summariseRejections(rejections) {
  const counts = {};

  for (const rejection of rejections) {
    counts[rejection.code] = (counts[rejection.code] || 0) + 1;
  }

  return Object.entries(counts)
    .map(([code, count]) => `${code} x${count}`)
    .join(", ");
}

/**
 * Strictly validates the model's reply against the backend reference map.
 *
 * Returns { ok: true, matches, rejections }  - matches carry the resolved
 *   Firestore `searchId`; an empty `matches` array is a VALID empty result.
 * Returns { ok: false, code, reason }        - the reply is unusable and the
 *   caller must retry or fail. Nothing is ever resolved from an invalid reply.
 */
function validateSarvamMatches(parsed, refToSearchId, minScore = MIN_SCORE) {
  if (looksLikeEchoedInput(parsed)) {
    return {
      ok: false,
      code: "echoed_input",
      reason: "the reply repeated the input data instead of returning matches",
    };
  }

  const rawMatches = extractMatchesArray(parsed);

  if (!rawMatches) {
    return {
      ok: false,
      code: "no_matches_array",
      reason: 'the reply had no top-level "matches" array',
    };
  }

  const accepted = [];
  const rejections = [];
  const seenRefs = new Set();

  rawMatches.forEach((item, index) => {
    const reject = (code, ref) => {
      rejections.push({ index, code, ref: cleanString(ref, 40) });
    };

    if (!isPlainObject(item)) return reject("not_an_object");

    const ref = item.candidateRef;

    // Exact lookup only: no trimming, no case folding, no fuzzy matching.
    if (typeof ref !== "string" || !refToSearchId.has(ref)) {
      return reject("unknown_candidate_ref", ref);
    }

    if (seenRefs.has(ref)) return reject("duplicate_candidate_ref", ref);
    seenRefs.add(ref);

    const score = item.score;

    if (
      typeof score !== "number" ||
      !Number.isFinite(score) ||
      score < 0 ||
      score > 100
    ) {
      return reject("invalid_score", ref);
    }

    if (score < minScore) return reject("below_min_score", ref);

    const reasonForCurrentUser = cleanString(item.reasonForCurrentUser, 600);
    const reasonForCandidate = cleanString(item.reasonForCandidate, 600);

    if (reasonForCurrentUser.length < MIN_REASON_LENGTH) {
      return reject("invalid_reason_for_current_user", ref);
    }

    if (reasonForCandidate.length < MIN_REASON_LENGTH) {
      return reject("invalid_reason_for_candidate", ref);
    }

    if (
      !Array.isArray(item.sharedSkills) ||
      !item.sharedSkills.every((skill) => typeof skill === "string")
    ) {
      return reject("invalid_shared_skills", ref);
    }

    accepted.push({
      candidateRef: ref,
      searchId: refToSearchId.get(ref),
      score: Math.round(score),
      reasonForCurrentUser,
      reasonForCandidate,
      sharedSkills: toStringList(item.sharedSkills, 8, 60),
    });
  });

  const structural = rejections.filter(
    (rejection) => rejection.code !== "below_min_score"
  );

  // Matches were returned, none usable, and at least one was malformed or
  // referenced an unknown candidate: that is a bad reply, not "no matches".
  if (rawMatches.length > 0 && accepted.length === 0 && structural.length > 0) {
    return {
      ok: false,
      code: "all_matches_invalid",
      reason: `every returned match failed validation (${summariseRejections(rejections)})`,
      rejections,
    };
  }

  return { ok: true, matches: accepted, rejections };
}

/* ==========================================
   AI MATCHING ENGINE
========================================== */

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Ranks candidates with Sarvam and returns validated matches. Each returned
 * match carries `searchId`, resolved by the backend from the temporary
 * candidateRef. At most MAX_MATCHING_ATTEMPTS requests are made.
 *
 * `options.caller` and `options.backoffMs` exist so tests can inject a fake
 * Sarvam client.
 */
async function askSarvamToRankMatches(currentSearch, candidateProfiles, options = {}) {
  const {
    caller = callSarvam,
    minScore = MIN_SCORE,
    backoffMs = 1500,
  } = options;

  if (!candidateProfiles.length) return [];

  const { refToSearchId, aiCandidates } = buildCandidateReferences(candidateProfiles);
  const currentUser = buildCurrentUserForAi(currentSearch);

  const failures = [];

  for (let attempt = 1; attempt <= MAX_MATCHING_ATTEMPTS; attempt++) {
    const messages =
      attempt === 1
        ? buildPrimaryMessages(currentUser, aiCandidates, minScore)
        : buildCorrectiveMessages(
            currentUser,
            aiCandidates,
            minScore,
            failures[failures.length - 1].reason
          );

    // The retry gets a larger token budget in case attempt 1 was truncated.
    const callOptions =
      attempt === 1
        ? {}
        : { maxTokens: Math.round(SARVAM_MAX_TOKENS * 1.5) };

    let outcome;

    try {
      const content = await caller(messages, callOptions);
      const parsed = parseModelJson(content);
      outcome = validateSarvamMatches(parsed, refToSearchId, minScore);
    } catch (error) {
      if (error.fatal) throw error;

      outcome = {
        ok: false,
        code: error.code || "sarvam_error",
        reason: error.message,
        httpRetry: error.code === "http_retryable" || error.code === "timeout",
      };
    }

    if (outcome.rejections?.length) {
      for (const rejection of outcome.rejections) {
        console.warn(
          `[LocalLens][Sarvam] Attempt ${attempt}: rejected match #${rejection.index}` +
            `${rejection.ref ? ` (candidateRef "${rejection.ref}")` : ""}: ${rejection.code}`
        );
      }
    }

    if (outcome.ok) {
      console.log(
        `[LocalLens][Sarvam] Attempt ${attempt} accepted: ${outcome.matches.length} valid match(es).`
      );

      return outcome.matches;
    }

    console.warn(
      `[LocalLens][Sarvam] Attempt ${attempt}/${MAX_MATCHING_ATTEMPTS} failed [${outcome.code}]: ${outcome.reason}`
    );

    failures.push(outcome);

    if (attempt < MAX_MATCHING_ATTEMPTS && outcome.httpRetry && backoffMs > 0) {
      await sleep(backoffMs);
    }
  }

  const summary = failures
    .map((failure, index) => `attempt ${index + 1}: ${failure.code}`)
    .join("; ");

  const lastFailure = failures[failures.length - 1];

  throw sarvamError(
    `AI matching could not produce a valid result after ${MAX_MATCHING_ATTEMPTS} attempts (${summary}). Last problem: ${lastFailure.reason}. Your search is saved, please retry.`,
    { status: lastFailure.code === "timeout" ? 504 : 502, code: "matching_failed" }
  );
}

/* ==========================================
   FIND CANDIDATES AND SAVE MATCHES
========================================== */

async function findAndSaveAiMatches(searchId, searchData) {
  console.log("\n========== LOCALLENS MATCHING ==========");
  console.log("Search ID:", searchId);
  console.log("User ID:", searchData.userId);
  console.log("Event:", searchData.eventTitle);

  const candidateSnapshot = await db
    .collection(SEARCHES)
    .where("eventId", "==", searchData.eventId)
    .where("eventSource", "==", searchData.eventSource)
    .limit(100)
    .get();

  const candidateSearches = candidateSnapshot.docs
    .filter((doc) => {
      const candidate = doc.data();

      return (
        doc.id !== searchId &&
        candidate.userId !== searchData.userId &&
        candidate.searchType === searchData.searchType &&
        !["closed", "cancelled"].includes(candidate.status)
      );
    })
    .slice(0, MAX_CANDIDATES);

  console.log("Eligible candidates:", candidateSearches.length);

  if (!candidateSearches.length) {
    return {
      createdCount: 0,
      matches: [],
      candidateCount: 0,
    };
  }

  const currentProfileDoc = await db
    .collection(USERS)
    .doc(searchData.userId)
    .get();

  const currentRawProfile = currentProfileDoc.exists
    ? currentProfileDoc.data()
    : {};

  const currentProfile = safeProfile(searchData.userId, currentRawProfile);

  console.log(
    "[LocalLens] Current profile availability:",
    describeProfileAvailability(
      currentRawProfile,
      currentProfileDoc.exists,
      currentProfile
    )
  );

  const candidateProfiles = await Promise.all(
    candidateSearches.map(async (candidateDoc, index) => {
      const candidate = candidateDoc.data();

      const profileDoc = await db
        .collection(USERS)
        .doc(candidate.userId)
        .get();

      const rawProfile = profileDoc.exists ? profileDoc.data() : {};
      const safeCandidateProfile = safeProfile(candidate.userId, rawProfile);

      console.log(
        `[LocalLens] Candidate #${index + 1} profile availability:`,
        describeProfileAvailability(
          rawProfile,
          profileDoc.exists,
          safeCandidateProfile
        )
      );

      return {
        searchId: candidateDoc.id,
        requirements: cleanString(candidate.requirements, 2000),
        profile: safeCandidateProfile,
      };
    })
  );

  console.log(
    `Sending ${candidateProfiles.length} candidate(s) to Sarvam.`
  );

  const aiMatches = await askSarvamToRankMatches(
    {
      searchType: searchData.searchType,
      eventTitle: searchData.eventTitle,
      eventCategory: searchData.eventCategory,
      requirements: searchData.requirements,
      profile: currentProfile,
    },
    candidateProfiles
  );

  console.log("Valid AI matches:", aiMatches.length);

  // Exact-ID lookup. aiMatch.searchId was resolved by the backend from the
  // temporary candidateRef; it is never text produced by the model.
  const candidateById = new Map(
    candidateSearches.map((doc) => [doc.id, doc])
  );

  let createdCount = 0;
  const savedMatches = [];

  for (const aiMatch of aiMatches) {
    const candidateDoc = candidateById.get(aiMatch.searchId);

    if (!candidateDoc) continue;

    const candidate = candidateDoc.data();

    const matchId = stableMatchId(searchId, candidateDoc.id);

    const matchRef = db.collection(MATCHES).doc(matchId);

    const created = await db.runTransaction(
      async (transaction) => {
        const existing = await transaction.get(matchRef);

        const now =
          admin.firestore.FieldValue.serverTimestamp();

        if (existing.exists) {
          const existingData = existing.data();
          const previousReasons =
            existingData.reasonsByUser &&
            typeof existingData.reasonsByUser === "object"
              ? existingData.reasonsByUser
              : {};

          // Keep an existing explanation if the new AI run returned an empty one.
          const mergedReasons = {
            ...previousReasons,
            [searchData.userId]:
              aiMatch.reasonForCurrentUser ||
              previousReasons[searchData.userId] ||
              "",
            [candidate.userId]:
              aiMatch.reasonForCandidate ||
              previousReasons[candidate.userId] ||
              "",
          };

          transaction.update(matchRef, {
            reasonsByUser: mergedReasons,
            aiReason:
              aiMatch.reasonForCurrentUser ||
              existingData.aiReason ||
              "",
            matchingHighlights: aiMatch.sharedSkills,
            compatibilityScore: aiMatch.score,
            updatedAt: now,
          });

          return false;
        }

        transaction.create(matchRef, {
          userIds: [
            searchData.userId,
            candidate.userId,
          ],

          searchIds: [
            searchId,
            candidateDoc.id,
          ],

          eventId: searchData.eventId,
          eventSource: searchData.eventSource,
          eventTitle: searchData.eventTitle,
          searchType: searchData.searchType,

          compatibilityScore: aiMatch.score,

          reasonsByUser: {
            [searchData.userId]:
              aiMatch.reasonForCurrentUser,

            [candidate.userId]:
              aiMatch.reasonForCandidate,
          },

          aiReason: aiMatch.reasonForCurrentUser,
          matchingHighlights: aiMatch.sharedSkills,

          matchedBy: "sarvam",
          model: SARVAM_MODEL,

          status: "pending",
          acceptedBy: [],

          createdAt: now,
          updatedAt: now,
        });

        transaction.update(
          db.collection(SEARCHES).doc(searchId),
          {
            status: "matches_found",
            matchCount:
              admin.firestore.FieldValue.increment(1),
            updatedAt: now,
          }
        );

        transaction.update(
          db.collection(SEARCHES).doc(candidateDoc.id),
          {
            status: "matches_found",
            matchCount:
              admin.firestore.FieldValue.increment(1),
            updatedAt: now,
          }
        );

        return true;
      }
    );

    if (created) createdCount++;

    savedMatches.push({
      matchId,
      candidateSearchId: candidateDoc.id,
      score: aiMatch.score,
    });
  }

  return {
    createdCount,
    matches: savedMatches,
    candidateCount: candidateProfiles.length,
  };
}

/* ==========================================
   CREATE SEARCH
   POST /api/team-matching/search
========================================== */

router.post("/search", verifyFirebaseUser, async (req, res) => {
  try {
    const {
      eventId,
      eventSource,
      eventTitle,
      eventCategory,
      searchType,
      requirements,
    } = req.body || {};

    if (
      !eventId ||
      !eventSource ||
      !eventTitle ||
      !searchType
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing required event or matching details.",
      });
    }

    if (!VALID_TYPES.includes(searchType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid search type.",
      });
    }

    if (
      typeof requirements !== "string" ||
      requirements.trim().length < 3 ||
      requirements.trim().length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Requirements must contain 3 to 2000 characters.",
      });
    }

    if (!SARVAM_API_KEY) {
      return res.status(503).json({
        success: false,
        code: "SARVAM_API_KEY_MISSING",
        message: "Add SARVAM_API_KEY to backend .env.",
      });
    }

    const uid = req.user.uid;
    const event = getEventSnapshot(req.body);
    const cleanRequirements = requirements.trim();

    if (!event.id || !event.source || !event.title) {
      return res.status(400).json({
        success: false,
        message: "Invalid event details.",
      });
    }

    console.log("\n[LocalLens] New search request");
    console.log("Authenticated UID:", uid);
    console.log("Event:", event.title);
    console.log("Requirements length:", cleanRequirements.length);

    // Find an existing active search for this account.
    const existingSnapshot = await db
      .collection(SEARCHES)
      .where("userId", "==", uid)
      .where("eventId", "==", event.id)
      .get();

    const existingSearch = existingSnapshot.docs.find((doc) => {
      const data = doc.data();

      return (
        data.eventSource === event.source &&
        data.searchType === searchType &&
        !["closed", "cancelled"].includes(data.status)
      );
    });

    let searchRef;
    let isNewSearch = false;

    if (existingSearch) {
      searchRef = existingSearch.ref;

      // Update requirements instead of silently keeping old ones.
      await searchRef.update({
        requirements: cleanRequirements,
        eventTitle: event.title,
        eventCategory: event.category,
        eventSnapshot: event,
        status: "searching",
        lastMatchingError:
          admin.firestore.FieldValue.delete(),
        updatedAt:
          admin.firestore.FieldValue.serverTimestamp(),
      });

      console.log(
        "[LocalLens] Updating existing search:",
        searchRef.id
      );
    } else {
      searchRef = await db
        .collection(SEARCHES)
        .add({
          userId: uid,
          userEmail: req.user.email,

          eventId: event.id,
          eventSource: event.source,
          eventTitle: event.title,
          eventCategory: event.category,
          eventSnapshot: event,

          searchType,
          requirements: cleanRequirements,

          status: "searching",
          matchCount: 0,
          matchingProvider: "sarvam",

          createdAt:
            admin.firestore.FieldValue.serverTimestamp(),

          updatedAt:
            admin.firestore.FieldValue.serverTimestamp(),
        });

      isNewSearch = true;
    }

    const searchData = {
      userId: uid,
      eventId: event.id,
      eventSource: event.source,
      eventTitle: event.title,
      eventCategory: event.category,
      eventSnapshot: event,
      searchType,
      requirements: cleanRequirements,
    };

    try {
      const result = await findAndSaveAiMatches(
        searchRef.id,
        searchData
      );

      const status = result.matches.length
        ? "matches_found"
        : "searching";

      await searchRef.update({
        status,
        lastMatchingError:
          admin.firestore.FieldValue.delete(),
        updatedAt:
          admin.firestore.FieldValue.serverTimestamp(),
      });

      return res.status(isNewSearch ? 201 : 200).json({
        success: true,
        alreadyExists: !isNewSearch,

        message: result.createdCount
          ? `Sarvam found ${result.createdCount} compatible match(es).`
          : "Search active. No new compatible users found yet.",

        searchId: searchRef.id,
        matchesFound: result.createdCount,
        candidateCount: result.candidateCount,
        matchingProvider: "sarvam",
        model: SARVAM_MODEL,

        search: {
          id: searchRef.id,
          event,
          searchType,
          requirements: cleanRequirements,
          status,
        },
      });
    } catch (aiError) {
      await searchRef.update({
        status: "searching",
        lastMatchingError: cleanString(
          aiError.message,
          500
        ),
        updatedAt:
          admin.firestore.FieldValue.serverTimestamp(),
      });

      console.error(
        "[LocalLens] Sarvam matching failed:",
        aiError
      );

      return res.status(aiError.status || 502).json({
        success: false,
        code: "SARVAM_MATCHING_FAILED",
        message: aiError.message,
        searchId: searchRef.id,
        searchSaved: true,
      });
    }
  } catch (error) {
    console.error(
      "[LocalLens] Creating search failed:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to start matchmaking.",
    });
  }
});

/* ==========================================
   GET MY SEARCHES
   GET /api/team-matching/my-searches
========================================== */

router.get(
  "/my-searches",
  verifyFirebaseUser,
  async (req, res) => {
    try {
      const uid = req.user.uid;

      const [searchSnapshot, matchSnapshot] =
        await Promise.all([
          db.collection(SEARCHES)
            .where("userId", "==", uid)
            .get(),

          db.collection(MATCHES)
            .where("userIds", "array-contains", uid)
            .get(),
        ]);

      const matches = await Promise.all(
        matchSnapshot.docs.map(async (doc) => {
          const match = doc.data();

          const otherUid = (match.userIds || [])
            .find((id) => id !== uid);

          if (!otherUid) return null;

          const profileDoc = await db
            .collection(USERS)
            .doc(otherUid)
            .get();

          return {
            id: doc.id,
            searchIds: match.searchIds || [],
            eventId: match.eventId,
            eventSource: match.eventSource,
            eventTitle: match.eventTitle,
            searchType: match.searchType,

            compatibilityScore:
              match.compatibilityScore || 0,

            // Explanation personalised for the logged-in user.
            aiReason: getReasonForUser(match, uid),

            matchingHighlights:
              match.matchingHighlights || [],

            matchedBy: match.matchedBy || "sarvam",
            status: getMatchStatus(match, uid),

            profile: safeProfile(
              otherUid,
              profileDoc.exists ? profileDoc.data() : {}
            ),

            createdAt: match.createdAt || null,
          };
        })
      );

      const validMatches = matches.filter(Boolean);

      const searches = searchSnapshot.docs
        .map((doc) => {
          const search = doc.data();

          return {
            id: doc.id,
            ...search,

            matches: validMatches.filter((match) =>
              match.searchIds.includes(doc.id)
            ),
          };
        })
        .sort(
          (a, b) =>
            timestampMillis(b.createdAt) -
            timestampMillis(a.createdAt)
        );

      return res.json({
        success: true,
        count: searches.length,
        searches,
      });
    } catch (error) {
      console.error(
        "[LocalLens] Loading searches failed:",
        error
      );

      return res.status(500).json({
        success: false,
        message: "Unable to load your searches.",
      });
    }
  }
);

/* ==========================================
   GET MATCHES FOR A SEARCH
   GET /api/team-matching/search/:searchId/matches
========================================== */

router.get(
  "/search/:searchId/matches",
  verifyFirebaseUser,
  async (req, res) => {
    try {
      const searchRef = db
        .collection(SEARCHES)
        .doc(req.params.searchId);

      const searchDoc = await searchRef.get();

      if (!searchDoc.exists) {
        return res.status(404).json({
          success: false,
          message: "Search not found.",
        });
      }

      const search = searchDoc.data();

      if (search.userId !== req.user.uid) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to this search.",
        });
      }

      const matchSnapshot = await db
        .collection(MATCHES)
        .where("searchIds", "array-contains", req.params.searchId)
        .get();

      const matches = await Promise.all(
        matchSnapshot.docs.map(async (doc) => {
          const match = doc.data();

          const otherUid = (match.userIds || [])
            .find((id) => id !== req.user.uid);

          if (!otherUid) return null;

          const profileDoc = await db
            .collection(USERS)
            .doc(otherUid)
            .get();

          return {
            id: doc.id,
            searchIds: match.searchIds || [],
            eventId: match.eventId,
            eventSource: match.eventSource,
            eventTitle: match.eventTitle,
            searchType: match.searchType,

            compatibilityScore:
              match.compatibilityScore || 0,

            // Return the explanation for this logged-in user.
            aiReason: getReasonForUser(match, req.user.uid),

            matchingHighlights:
              match.matchingHighlights || [],

            matchedBy: match.matchedBy || "sarvam",
            status: getMatchStatus(match, req.user.uid),

            profile: safeProfile(
              otherUid,
              profileDoc.exists ? profileDoc.data() : {}
            ),

            createdAt: match.createdAt || null,
          };
        })
      );

      return res.json({
        success: true,
        searchId: req.params.searchId,
        count: matches.filter(Boolean).length,
        matches: matches.filter(Boolean),
      });
    } catch (error) {
      console.error(
        "[LocalLens] Loading search matches failed:",
        error
      );

      return res.status(500).json({
        success: false,
        message: "Unable to load matches.",
      });
    }
  }
);
/* ==========================================
   ACCEPT / DECLINE MATCH
   POST /api/team-matching/matches/:matchId/respond
========================================== */

router.post(
  "/matches/:matchId/respond",
  verifyFirebaseUser,
  async (req, res) => {
    try {
      const action = req.body?.action;

      if (!["accept", "decline"].includes(action)) {
        return res.status(400).json({
          success: false,
          message: "Action must be accept or decline.",
        });
      }

      const matchRef = db
        .collection(MATCHES)
        .doc(req.params.matchId);

      const result = await db.runTransaction(
        async (transaction) => {
          const matchDoc = await transaction.get(matchRef);

          if (!matchDoc.exists) {
            const error = new Error("Match not found.");
            error.status = 404;
            throw error;
          }

          const match = matchDoc.data();

          if (
            !Array.isArray(match.userIds) ||
            !match.userIds.includes(req.user.uid)
          ) {
            const error = new Error(
              "You are not part of this match."
            );

            error.status = 403;
            throw error;
          }

          if (match.status === "declined") {
            return {
              status: "declined",
              connected: false,
            };
          }

          if (match.status === "connected") {
            return {
              status: "connected",
              connected: true,
            };
          }

          const now =
            admin.firestore.FieldValue.serverTimestamp();

          if (action === "decline") {
            transaction.update(matchRef, {
              status: "declined",
              declinedBy: req.user.uid,
              updatedAt: now,
            });

            return {
              status: "declined",
              connected: false,
            };
          }

          const acceptedBy = Array.isArray(match.acceptedBy)
            ? match.acceptedBy
            : [];

          const nextAccepted = [
            ...new Set([
              ...acceptedBy,
              req.user.uid,
            ]),
          ];

          const connected = match.userIds.every(
            (uid) => nextAccepted.includes(uid)
          );

          transaction.update(matchRef, {
            acceptedBy: nextAccepted,
            status: connected ? "connected" : "pending",
            updatedAt: now,

            ...(connected ? { connectedAt: now } : {}),
          });

          return {
            status: connected ? "connected" : "accepted_by_you",
            connected,
          };
        }
      );

      return res.json({
        success: true,

        message: result.connected
          ? "Both users accepted. You are now connected."
          : action === "decline"
            ? "Match declined."
            : "Your acceptance has been saved. Waiting for the other user.",

        ...result,
        contactDetailsShared: false,
      });
    } catch (error) {
      console.error(
        "[LocalLens] Match response failed:",
        error
      );

      return res.status(error.status || 500).json({
        success: false,
        message: error.message || "Unable to update match.",
      });
    }
  }
);

/* ==========================================
   RETRY SARVAM MATCHING
   POST /api/team-matching/search/:searchId/retry
========================================== */

router.post(
  "/search/:searchId/retry",
  verifyFirebaseUser,
  async (req, res) => {
    try {
      if (!SARVAM_API_KEY) {
        return res.status(503).json({
          success: false,
          code: "SARVAM_API_KEY_MISSING",
          message: "Add SARVAM_API_KEY to backend .env.",
        });
      }

      const searchRef = db
        .collection(SEARCHES)
        .doc(req.params.searchId);

      const searchDoc = await searchRef.get();

      if (!searchDoc.exists) {
        return res.status(404).json({
          success: false,
          message: "Search not found.",
        });
      }

      const search = searchDoc.data();

      if (search.userId !== req.user.uid) {
        return res.status(403).json({
          success: false,
          message: "You cannot retry this search.",
        });
      }

      if (["closed", "cancelled"].includes(search.status)) {
        return res.status(409).json({
          success: false,
          message: "This search is closed.",
        });
      }

      let result;

      try {
        result = await findAndSaveAiMatches(
          req.params.searchId,
          {
            ...search,
            userId: req.user.uid,
          }
        );
      } catch (matchingError) {
        // Keep the search (and its current status) and record why it failed.
        await searchRef
          .update({
            lastMatchingError: cleanString(matchingError.message, 500),
            updatedAt:
              admin.firestore.FieldValue.serverTimestamp(),
          })
          .catch((updateError) =>
            console.error(
              "[LocalLens] Could not save lastMatchingError:",
              updateError.message
            )
          );

        throw matchingError;
      }

      await searchRef.update({
        status: result.matches.length
          ? "matches_found"
          : "searching",

        lastMatchingError:
          admin.firestore.FieldValue.delete(),

        updatedAt:
          admin.firestore.FieldValue.serverTimestamp(),
      });

      return res.json({
        success: true,

        message: result.createdCount
          ? `Sarvam found ${result.createdCount} new match(es).`
          : "No new compatible matches found yet.",

        matchesFound: result.createdCount,
        candidateCount: result.candidateCount,
        matchingProvider: "sarvam",
        model: SARVAM_MODEL,
      });
    } catch (error) {
      console.error(
        "[LocalLens] Sarvam retry failed:",
        error
      );

      return res.status(error.status || 502).json({
        success: false,
        message: error.message || "Unable to retry AI matching.",
      });
    }
  }
);

/* ==========================================
   CLOSE SEARCH
   PATCH /api/team-matching/search/:searchId/close
========================================== */

router.patch(
  "/search/:searchId/close",
  verifyFirebaseUser,
  async (req, res) => {
    try {
      const searchRef = db
        .collection(SEARCHES)
        .doc(req.params.searchId);

      const searchDoc = await searchRef.get();

      if (!searchDoc.exists) {
        return res.status(404).json({
          success: false,
          message: "Search not found.",
        });
      }

      if (searchDoc.data().userId !== req.user.uid) {
        return res.status(403).json({
          success: false,
          message: "You cannot close this search.",
        });
      }

      await searchRef.update({
        status: "closed",
        updatedAt:
          admin.firestore.FieldValue.serverTimestamp(),
      });

      return res.json({
        success: true,
        message: "Your search has been closed.",
      });
    } catch (error) {
      console.error(
        "[LocalLens] Closing search failed:",
        error
      );

      return res.status(500).json({
        success: false,
        message: "Unable to close search.",
      });
    }
  }
);

/* ==========================================
   EXPORT ROUTER
========================================== */

export default router;

// Named exports used only by the automated tests; the app imports the default router.
export const __testing = {
  toStringList,
  safeProfile,
  extractSkillsFromProfile,
  parseModelJson,
  extractMatchesArray,
  looksLikeEchoedInput,
  validateSarvamMatches,
  buildCandidateReferences,
  buildPrimaryMessages,
  buildCorrectiveMessages,
  askSarvamToRankMatches,
  callSarvam,
  findAndSaveAiMatches,
  stableMatchId,
  unsupportedSarvamParams,
};