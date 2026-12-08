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

function cleanArray(value, max = 20) {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item) => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, max);
}

function timestampMillis(value) {
  if (value?.toMillis) return value.toMillis();

  const result = new Date(value || 0).getTime();
  return Number.isNaN(result) ? 0 : result;
}

const PROFILE_SKILL_TERMS = [
  "JavaScript", "TypeScript", "React.js", "React", "HTML", "CSS",
  "Tailwind CSS", "Node.js", "Express.js", "Python", "Java", "C",
  "C++", "Firebase", "Firestore", "MongoDB", "MySQL", "PostgreSQL",
  "REST APIs", "REST API", "FastAPI", "Django", "Flask",
  "AI/ML", "Machine Learning", "Deep Learning", "LLM APIs",
  "API Integration", "UI/UX", "Figma", "Git", "GitHub",
  "Docker", "AWS", "Cloud", "Data Structures", "DSA"
];

function extractSkillsFromProfile(profile = {}) {
  const explicitSkills = cleanArray(
    profile.skills || profile.technicalSkills || profile.techStack,
    40
  );

  const bio = cleanString(
    [profile.bio, profile.about, profile.description].filter(Boolean).join(" "),
    3000
  );

  const combinedText = bio.toLowerCase();
  const inferredFromBio = PROFILE_SKILL_TERMS.filter((skill) =>
    combinedText.includes(skill.toLowerCase())
  );

  return [...new Set([...explicitSkills, ...inferredFromBio])].slice(0, 40);
}

function safeProfile(uid, profile = {}) {
  return {
    uid,
    name: cleanString(profile.name || profile.displayName, 80) || "LocalLens member",
    photoURL: cleanString(
      profile.photoURL || profile.photoUrl || profile.avatar,
      1000
    ),
    bio: cleanString(
      profile.bio || profile.about || profile.description,
      1000
    ),
    skills: extractSkillsFromProfile(profile),
    interests: cleanArray(
      profile.interests || profile.hobbies,
      30
    ),
    college: cleanString(
      profile.college || profile.collegeName || profile.institution,
      120
    ),
    course: cleanString(profile.course || profile.branch, 100),
    year: cleanString(
      profile.year || profile.studyYear || profile.academicYear,
      50
    ),
    preferredRoles: cleanArray(
      profile.preferredRoles || profile.roles,
      20
    ),
  };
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
   SARVAM JSON PARSER
========================================== */


function parseJsonFromModel(content) {
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Sarvam returned an empty response.");
  }

  let text = content
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  // First: try parsing the complete response.
  const candidates = [text];

  // Also try extracting JSON if Sarvam adds explanatory text.
  const firstObject = text.indexOf("{");
  const lastObject = text.lastIndexOf("}");

  const firstArray = text.indexOf("[");
  const lastArray = text.lastIndexOf("]");

  if (firstObject !== -1 && lastObject > firstObject) {
    candidates.push(text.slice(firstObject, lastObject + 1));
  }

  if (firstArray !== -1 && lastArray > firstArray) {
    candidates.push(text.slice(firstArray, lastArray + 1));
  }

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      try {
        return JSON.parse(
          candidate.replace(/,\s*([}\]])/g, "$1")
        );
      } catch {
        // Try the next candidate.
      }
    }
  }

  console.error(
    "[LocalLens][Sarvam] Invalid JSON excerpt:",
    text.slice(0, 3000)
  );

  throw new Error("Sarvam returned invalid JSON.");
}


/* ==========================================
   SARVAM API REQUEST
========================================== */

async function callSarvam(messages, maxTokens = 2500) {
  if (!SARVAM_API_KEY) {
    const error = new Error(
      "SARVAM_API_KEY is missing. Add it to backend .env."
    );

    error.status = 503;
    throw error;
  }

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    45000
  );

  try {
    const response = await fetch(SARVAM_URL, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": SARVAM_API_KEY,
      },

      body: JSON.stringify({
        model: SARVAM_MODEL,
        messages,
        temperature: 0.1,
        max_tokens: maxTokens,
        response_format: {
          type: "json_object",
        },
      }),

      signal: controller.signal,
    });

    const raw = await response.text();

    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      console.error(
        "[LocalLens][Sarvam] Unreadable raw response:",
        raw.slice(0, 3000)
      );

      throw new Error(
        `Sarvam returned an unreadable response. HTTP ${response.status}.`
      );
    }

    console.log(
      "\n[LocalLens][Sarvam] HTTP status:",
      response.status
    );

    console.log(
      "[LocalLens][Sarvam] FULL RESPONSE:",
      JSON.stringify(data, null, 2)
    );

    if (!response.ok) {
      const error = new Error(
        data?.error?.message ||
        data?.message ||
        `Sarvam API failed with HTTP ${response.status}.`
      );

      error.status = response.status === 429 ? 503 : 502;
      throw error;
    }

    let content = data?.choices?.[0]?.message?.content;

    if (content && typeof content === "object") {
      content = JSON.stringify(content);
    }

    if (
      typeof content !== "string" ||
      !content.trim()
    ) {
      throw new Error(
        "Sarvam response did not contain usable message content. Check [LocalLens][Sarvam] FULL RESPONSE in the backend terminal."
      );
    }

    console.log(
      "[LocalLens][Sarvam] MODEL CONTENT:",
      content
    );

    return content;
  } catch (error) {
    if (error.name === "AbortError") {
      const timeoutError = new Error(
        "Sarvam request timed out. Please retry."
      );

      timeoutError.status = 504;
      throw timeoutError;
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

/* ==========================================
   REPAIR MALFORMED SARVAM JSON
========================================== */

async function repairSarvamJson(rawContent) {
  const messages = [
    {
      role: "system",
      content: `You repair JSON. Return ONLY valid JSON with this exact shape:
{"matches":[{"searchId":"candidate ID","score":75,"reasonForCurrentUser":"reason","reasonForCandidate":"reason","sharedSkills":["skill"]}]}
If no match can be recovered, return {"matches":[]}. Never repeat the input object.`
    },
    {
      role: "user",
      content: `Repair this JSON into the required matches format. Do not echo it: ${String(rawContent).slice(0, 8000)}`
    }
  ];

  const repairedContent = await callSarvam(messages, 1800);
  return parseJsonFromModel(repairedContent);
}

/* ==========================================
   EXTRACT MATCHES FROM SARVAM RESPONSE
========================================== */


function extractMatches(parsed, depth = 0) {
  if (!parsed || depth > 8) return null;

  // Sarvam may return the matches array directly.
  if (Array.isArray(parsed)) {
    if (
      parsed.length === 0 ||
      parsed.some(
        (item) =>
          item &&
          typeof item === "object" &&
          !Array.isArray(item) &&
          ("searchId" in item || "search_id" in item)
      )
    ) {
      return parsed;
    }

    for (const item of parsed) {
      const result = extractMatches(item, depth + 1);
      if (Array.isArray(result)) return result;
    }

    return null;
  }

  if (typeof parsed !== "object") return null;

  // Standard and common nested response structures.
  const possibleKeys = [
    "matches",
    "result",
    "data",
    "output",
    "response",
    "content",
    "text"
  ];

  for (const key of possibleKeys) {
    if (!(key in parsed)) continue;

    const value = parsed[key];

    if (key === "matches" && Array.isArray(value)) {
      return value;
    }

    // Sometimes the model puts JSON inside a string.
    if (typeof value === "string") {
      try {
        const nested = parseJsonFromModel(value);
        const result = extractMatches(nested, depth + 1);
        if (Array.isArray(result)) return result;
      } catch {
        // Continue checking other fields.
      }
    }

    const result = extractMatches(value, depth + 1);
    if (Array.isArray(result)) return result;
  }

  return null;
}


/* ==========================================
   AI MATCHING ENGINE
========================================== */


async function askSarvamToRankMatches(currentSearch, candidateProfiles) {
  if (!candidateProfiles.length) return [];
    const candidateIds = candidateProfiles.map((candidate) => candidate.searchId);

  const systemPrompt = `
You are LocalLens, an AI teammate and event-buddy matching engine.
You MUST perform the matching task. Never echo the input data.
Compare the current user with each candidate using their profile AND their event-specific requirements.

For teammate searches, reward complementary skills (frontend + backend, React + Node, Python + AI/ML), relevant experience, roles and project goals.
For event-buddy searches, reward genuinely shared interests, event goals and expectations.
Do not assume skills that are not present in the supplied profile or requirements.
Do not use sensitive personal characteristics.

Return ONLY a JSON object in this exact schema:
{
  "matches": [
    {
      "searchId": "one of the supplied candidate search IDs",
      "score": 80,
      "reasonForCurrentUser": "Explain why this candidate is a good match for the current user, citing specific profile and requirement evidence.",
      "reasonForCandidate": "Explain why the current user is a good match for this candidate, citing specific profile and requirement evidence.",
      "sharedSkills": ["React.js", "Node.js"]
    }
  ]
}

Return {"matches":[]} if no candidate reaches ${MIN_SCORE}/100.
Never return currentSearch, candidates, minimumScore, markdown, or any other top-level fields.
`;

  const payload = {
    currentUser: currentSearch,
    candidates: candidateProfiles,
    allowedCandidateSearchIds: candidateIds,
    minimumScore: MIN_SCORE
  };

  const firstMessages = [
    { role: "system", content: systemPrompt },
    {
      role: "user",
      content:
        "Evaluate the following users now. Do not summarize or repeat this payload. Produce the required matches JSON only:\n" +
        JSON.stringify(payload)
    }
  ];

  let rawContent = await callSarvam(firstMessages, 2200);
  let parsed = null;

  const parseAndExtract = (content) => {
    const result = parseJsonFromModel(content);

    if (
      result &&
      typeof result === "object" &&
      !Array.isArray(result) &&
      ("currentSearch" in result || "currentUser" in result || "candidates" in result)
    ) {
      return { parsed: result, matches: null, echoed: true };
    }

    return { parsed: result, matches: extractMatches(result), echoed: false };
  };

  try {
    const first = parseAndExtract(rawContent);
    parsed = first.parsed;

    if (Array.isArray(first.matches)) {
      return normalizeSarvamMatches(first.matches, candidateIds);
    }

    if (!first.echoed) {
      console.warn("[LocalLens][Sarvam] Response JSON had no matches array.");
    } else {
      console.warn("[LocalLens][Sarvam] Model echoed the input payload; sending a fresh matching prompt.");
    }
  } catch (error) {
    console.warn("[LocalLens][Sarvam] First response was not valid JSON:", error.message);
  }

  const compactCurrent = {
    searchId: currentSearch.id,
    searchType: currentSearch.searchType,
    requirements: currentSearch.requirements,
    profile: currentSearch.profile
  };

  const compactCandidates = candidateProfiles.map((candidate) => ({
    searchId: candidate.searchId,
    requirements: candidate.requirements,
    profile: candidate.profile
  }));

  const retryMessages = [
    {
      role: "system",
      content:
        "You are a matchmaking evaluator. You must evaluate the people and generate the requested result. Do not echo or summarize input. Output only JSON: " +
        '{"matches":[{"searchId":"candidate ID","score":80,"reasonForCurrentUser":"personalised reason","reasonForCandidate":"personalised reason","sharedSkills":["skill"]}]}'
    },
    {
      role: "user",
      content: `Match current user against the candidate list. Current user:\n${JSON.stringify(compactCurrent)}\nCandidates:\n${JSON.stringify(compactCandidates)}\nOnly use these candidate IDs: ${candidateIds.join(", ")}. Score from 0-100; include only scores >= ${MIN_SCORE}. Explain the match separately from each person's perspective. Return {"matches":[]} if none qualify.`
    }
  ];

  rawContent = await callSarvam(retryMessages, 2200);

  try {
    const retry = parseAndExtract(rawContent);

    if (Array.isArray(retry.matches)) {
      return normalizeSarvamMatches(retry.matches, candidateIds);
    }

    parsed = retry.parsed;

    console.error(
      "[LocalLens][Sarvam] Retry did not produce matches. Response:",
      JSON.stringify(parsed).slice(0, 3000)
    );
  } catch (error) {
    console.error("[LocalLens][Sarvam] Retry parsing failed:", error.message);
  }

  throw new Error(
    "Sarvam did not return a valid matches array after two matching attempts. Check the [LocalLens][Sarvam] MODEL CONTENT logs."
  );
}

function normalizeSarvamMatches(matches, candidateIds) {
  const allowedIds = new Set(candidateIds);
  const seen = new Set();

  return matches
    .filter((match) => {
      if (
        !match ||
        typeof (match.searchId || match.search_id) !== "string" ||
!allowedIds.has(match.searchId || match.search_id) ||
        seen.has(match.searchId || match.search_id)
      ) return false;

      const score = Number(match.score);

      if (!Number.isFinite(score) || score < MIN_SCORE || score > 100) {
        return false;
      }

      match.searchId = match.searchId || match.search_id;
seen.add(match.searchId);
      return true;
    })
    .map((match) => ({
      searchId: match.searchId,
      score: Math.round(Number(match.score)),
      reasonForCurrentUser: cleanString(
        match.reasonForCurrentUser ||
          match.reason_for_current_user ||
          match.reasonForUser ||
          match.reason,
        600
      ),
      reasonForCandidate: cleanString(
        match.reasonForCandidate ||
          match.reason_for_candidate ||
          match.reasonForOther ||
          match.reason,
        600
      ),
      sharedSkills: cleanArray(match.sharedSkills, 8)
    }));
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

  const currentProfile = safeProfile(
    searchData.userId,
    currentProfileDoc.exists
      ? currentProfileDoc.data()
      : {}
  );

  console.log("[LocalLens] Current profile skills:", currentProfile.skills);

  const candidateProfiles = await Promise.all(
    candidateSearches.map(async (candidateDoc) => {
      const candidate = candidateDoc.data();

      const profileDoc = await db
        .collection(USERS)
        .doc(candidate.userId)
        .get();

      const safeCandidateProfile = safeProfile(
        candidate.userId,
        profileDoc.exists ? profileDoc.data() : {}
      );

      console.log(
        `[LocalLens] Candidate ${candidateDoc.id} profile skills:`,
        safeCandidateProfile.skills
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
      id: searchId,
      searchType: searchData.searchType,
      eventTitle: searchData.eventTitle,
      eventCategory: searchData.eventCategory,
      requirements: searchData.requirements,
      profile: currentProfile,
    },
    candidateProfiles
  );

  console.log("Valid AI matches:", aiMatches.length);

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
    console.log("Requirements:", cleanRequirements);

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

      const status = result.createdCount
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

      const result = await findAndSaveAiMatches(
        req.params.searchId,
        {
          ...search,
          userId: req.user.uid,
        }
      );

      await searchRef.update({
        status: result.createdCount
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