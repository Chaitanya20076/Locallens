
import express from "express";

const router = express.Router();

const TAVILY_URL = "https://api.tavily.com/search";

const VALID_TYPES = ["college", "github", "linkedin"];

const RATE_LIMIT_WINDOW = 60 * 1000;
const RATE_LIMIT_MAX = 12;

const requestWindows = new Map();

// ==========================================
// RATE LIMITING
// ==========================================

function rateLimit(req, res, next) {
  const key = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();

  let entry = requestWindows.get(key);

  if (!entry || now >= entry.resetAt) {
    entry = {
      count: 0,
      resetAt: now + RATE_LIMIT_WINDOW,
    };
  }

  entry.count++;
  requestWindows.set(key, entry);

  if (entry.count > RATE_LIMIT_MAX) {
    return res.status(429).json({
      status: "unavailable",
      message: "Too many verification attempts. Please try again later.",
    });
  }

  next();
}

// ==========================================
// URL HELPERS
// ==========================================

function normalize(value = "") {
  return String(value).trim();
}

function parseHttpUrl(value) {
  try {
    const url = new URL(
      /^https?:\/\//i.test(value)
        ? value
        : `https://${value}`
    );

    if (!["http:", "https:"].includes(url.protocol)) {
      return null;
    }

    return url;
  } catch {
    return null;
  }
}

function getProfileIdentity(type, value) {
  const url = parseHttpUrl(value);

  if (!url) return null;

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const parts = url.pathname.split("/").filter(Boolean);

  if (type === "github") {
    if (host !== "github.com" || parts.length !== 1) {
      return null;
    }

    const username = parts[0];

    if (
      !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(username)
    ) {
      return null;
    }

    return username;
  }

  if (type === "linkedin") {
    if (
      host !== "linkedin.com" ||
      parts.length !== 2 ||
      parts[0].toLowerCase() !== "in"
    ) {
      return null;
    }

    const username = parts[1];

    if (!/^[A-Za-z0-9_%.-]+$/.test(username)) {
      return null;
    }

    return username;
  }

  return null;
}

// ==========================================
// GITHUB VERIFICATION
// Official GitHub public API
// ==========================================

async function verifyGithub(username) {
  const response = await fetch(
    `https://api.github.com/users/${encodeURIComponent(username)}`,
    {
      method: "GET",
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "LocalLens-Profile-Verification",
      },
      signal: AbortSignal.timeout(12000),
    }
  );

  if (response.status === 404) {
    return {
      status: "invalid",
      message: "No public GitHub account was found for this username.",
    };
  }

  if (response.status === 403 || response.status === 429) {
    return {
      status: "unavailable",
      message: "GitHub API rate limit reached. Please try again later.",
    };
  }

  if (!response.ok) {
    return {
      status: "unavailable",
      message: "GitHub verification is temporarily unavailable.",
    };
  }

  const user = await response.json();

  return {
    status: "verified",
    message: "Existing and verified on GitHub.",
    matchedUrl: user.html_url,
    sourceTitle: user.name || user.login,
  };
}

// ==========================================
// TAVILY SEARCH HELPER
// ==========================================

async function searchTavily(query, includeDomains = []) {
  if (!process.env.TAVILY_API_KEY) {
    throw new Error("Tavily API key is not configured.");
  }

  const response = await fetch(TAVILY_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.TAVILY_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query,
      search_depth: "advanced",
      topic: "general",
      max_results: 8,
      include_domains: includeDomains,
      include_answer: false,
    }),
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    const detail = await response.text();

    console.error(
      "Tavily API error:",
      response.status,
      detail.slice(0, 500)
    );

    throw new Error(
      `Tavily verification failed with status ${response.status}.`
    );
  }

  return response.json();
}

// ==========================================
// LINKEDIN VERIFICATION
// Exact public profile URL search
// ==========================================

function normalizeLinkedInPath(pathname) {
  return pathname
    .replace(/\/+$/, "")
    .split("/")
    .filter(Boolean)
    .map((part) => decodeURIComponent(part).toLowerCase())
    .join("/");
}

function findLinkedInMatch(results, expectedUrl) {
  const expected = parseHttpUrl(expectedUrl);

  if (!expected) return null;

  const expectedPath = normalizeLinkedInPath(expected.pathname);

  return results.find((item) => {
    const resultUrl = parseHttpUrl(item.url || "");

    if (!resultUrl) return false;

    const host = resultUrl.hostname
      .toLowerCase()
      .replace(/^www\./, "");

    if (host !== "linkedin.com") return false;

    return (
      normalizeLinkedInPath(resultUrl.pathname) === expectedPath
    );
  });
}

async function verifyLinkedIn(profileUrl, username) {
  const data = await searchTavily(
    `Find the exact public LinkedIn profile URL "${profileUrl}". Search for LinkedIn member profile ${username}.`,
    ["linkedin.com"]
  );

  const results = Array.isArray(data.results)
    ? data.results
    : [];

  const match = findLinkedInMatch(results, profileUrl);

  if (match) {
    return {
      status: "verified",
      message: "Existing and verified through a matching public LinkedIn result.",
      matchedUrl: match.url,
      sourceTitle: match.title || "",
    };
  }

  return {
    status: "unavailable",
    message:
      "We couldn't confirm this LinkedIn profile through public search. LinkedIn may hide profiles from search engines. This does not mean the profile is nonexistent.",
  };
}

// ==========================================
// COLLEGE VERIFICATION
// Tavily public web search
// ==========================================

function findCollegeMatch(results, collegeName) {
  const terms = collegeName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2);

  if (!terms.length) return null;

  return results.find((item) => {
    const searchable = (
      `${item.title || ""} ${item.content || ""} ${item.url || ""}`
    )
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ");

    const matched = terms.filter((term) =>
      searchable.includes(term)
    );

    return (
      matched.length >=
      Math.max(2, Math.ceil(terms.length * 0.65))
    );
  });
}

async function verifyCollege(collegeName) {
  const data = await searchTavily(
    `"${collegeName}" official college university institute India`
  );

  const results = Array.isArray(data.results)
    ? data.results
    : [];

  const match = findCollegeMatch(results, collegeName);

  if (match) {
    return {
      status: "verified",
      message: "Matching public institution result found.",
      matchedUrl: match.url || "",
      sourceTitle: match.title || "",
    };
  }

  return {
    status: "unavailable",
    message:
      "We couldn't confirm this institution through available public search results. Check the spelling or try its official name.",
  };
}

// ==========================================
// MAIN PROFILE VERIFICATION ROUTE
// POST /api/verification/profile
// ==========================================

router.post("/profile", rateLimit, async (req, res) => {
  try {
    const type = String(req.body?.type || "").toLowerCase();
    const value = normalize(req.body?.value);

    if (!VALID_TYPES.includes(type)) {
      return res.status(400).json({
        status: "invalid",
        message: "Unsupported verification type.",
      });
    }

    if (!value || value.length > 180) {
      return res.status(400).json({
        status: "invalid",
        message: "Please enter a valid value.",
      });
    }

    let result;

    // GITHUB
    if (type === "github") {
      const username = getProfileIdentity("github", value);

      if (!username) {
        return res.status(400).json({
          status: "invalid",
          message: "Enter a valid GitHub profile URL.",
        });
      }

      result = await verifyGithub(username);
    }

    // LINKEDIN
    else if (type === "linkedin") {
      const username = getProfileIdentity("linkedin", value);

      if (!username) {
        return res.status(400).json({
          status: "invalid",
          message: "Enter a valid LinkedIn profile URL, such as https://www.linkedin.com/in/username/.",
        });
      }

      const profileUrl =
        `https://www.linkedin.com/in/${username}`;

      result = await verifyLinkedIn(profileUrl, username);
    }

    // COLLEGE
    else if (type === "college") {
      if (value.length < 4) {
        return res.status(400).json({
          status: "invalid",
          message: "Enter the full institution name.",
        });
      }

      result = await verifyCollege(value);
    }

    const statusCode =
      result.status === "unavailable" ? 503 : 200;

    return res.status(statusCode).json(result);

  } catch (error) {
    console.error("Profile verification error:", error);

    return res.status(503).json({
      status: "unavailable",
      message:
        error.name === "TimeoutError"
          ? "Verification timed out. Please try again."
          : error.message || "Verification is temporarily unavailable.",
    });
  }
});

export default router;
