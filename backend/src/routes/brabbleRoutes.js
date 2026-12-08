
import express from "express";

const router = express.Router();

const BRABBLE_BASE_URL = "https://brabble.ai/api";

const CACHE_DURATION = 15 * 60 * 1000;

const SUPPORTED_HUBS = [
  "hackathons",
  "coding-contests",
];

let cache = {
  data: null,
  expiresAt: 0,
};

async function brabbleRequest(params = {}) {
  const apiKey = process.env.BRABBLE_API_KEY;

  if (!apiKey) {
    throw new Error(
      "BRABBLE_API_KEY is missing from the backend .env file."
    );
  }

  const url = new URL(`${BRABBLE_BASE_URL}/listings`);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  });

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
      "x-api-key": apiKey,
    },
    signal: AbortSignal.timeout(25000),
  });

  const responseText = await response.text();

  let data;

  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error(
      `Brabble returned invalid JSON (HTTP ${response.status}).`
    );
  }

  if (!response.ok) {
    const error = new Error(
      data.error ||
      data.message ||
      `Brabble request failed with HTTP ${response.status}.`
    );

    error.statusCode = response.status;
    throw error;
  }

  return {
    data,
    rateLimit: {
      limit: response.headers.get("x-ratelimit-limit"),
      remaining: response.headers.get("x-ratelimit-remaining"),
    },
  };
}

function sendError(res, error, fallbackMessage) {
  console.error(fallbackMessage, error);

  return res.status(error.statusCode || 503).json({
    success: false,
    message: error.message || fallbackMessage,
  });
}

function normalizeListing(listing) {
  if (!listing || !listing.id || !listing.title || !listing.url) {
    return null;
  }

  return {
    id: String(listing.id),
    title: listing.title,
    organiser: listing.organiser || "Organiser not specified",
    type: listing.type || "COMPETITION",
    kind: listing.kind || "",
    platform: listing.platform || "",
    url: listing.url,
    shareUrl: listing.shareUrl || "",
    deadline: listing.deadline || null,
    mode: listing.mode || "",
    city: listing.city || "",
    prize: listing.prize || {
      label: "See listing",
      inr: null,
    },
    team: listing.team || "",
    fee: listing.fee || "",
    eligibility: Array.isArray(listing.eligibility)
      ? listing.eligibility
      : [],
    registered: listing.registered ?? null,
  };
}

function getDeadlineTimestamp(listing) {
  const timestamp = new Date(listing.deadline).getTime();

  return Number.isFinite(timestamp)
    ? timestamp
    : Number.MAX_SAFE_INTEGER;
}

async function fetchAllTechnicalListings({ city, q, mode }) {
  const allListings = [];
  const metadata = [];
  const rateLimits = [];

  for (const hub of SUPPORTED_HUBS) {
    const params = {
      hub,
      limit: 200,
    };

    if (city) params.city = city;
    if (q) params.q = q;
    if (mode) params.mode = mode;

    const result = await brabbleRequest(params);

    const listings = Array.isArray(result.data.listings)
      ? result.data.listings
      : [];

    allListings.push(...listings);

    metadata.push({
      hub,
      total: result.data.total ?? listings.length,
      count: result.data.count ?? listings.length,
      refreshedAt: result.data.refreshedAt || null,
      origin: result.data.origin || null,
      attribution: result.data.attribution || "",
    });

    rateLimits.push(result.rateLimit);
  }

  const uniqueListings = new Map();

  for (const rawListing of allListings) {
    const listing = normalizeListing(rawListing);

    if (!listing) continue;

    if (!uniqueListings.has(listing.id)) {
      uniqueListings.set(listing.id, listing);
    }
  }

  const listings = Array.from(uniqueListings.values());

  listings.sort(
    (a, b) => getDeadlineTimestamp(a) - getDeadlineTimestamp(b)
  );

  return {
    listings,
    metadata,
    rateLimits,
  };
}

/*
  GET /health
*/
router.get("/health", (req, res) => {
  res.json({
    success: true,
    provider: "Brabble",
    configured: Boolean(process.env.BRABBLE_API_KEY),
    message: process.env.BRABBLE_API_KEY
      ? "Brabble API key is configured."
      : "Add BRABBLE_API_KEY to your backend .env file.",
  });
});

/*
  GET /listings

  Examples:

  /listings
  /listings?city=bengaluru
  /listings?hub=hackathons
  /listings?hub=coding-contests
  /listings?type=HACKATHON
  /listings?mode=ONLINE
  /listings?q=AI
  /listings?limit=10&offset=0

  Without a hub parameter, both technical hubs
  are fetched and combined.
*/
router.get("/listings", async (req, res) => {
  try {
    const requestedHub = String(req.query.hub || "").trim();

    if (
      requestedHub &&
      !SUPPORTED_HUBS.includes(requestedHub)
    ) {
      return res.status(400).json({
        success: false,
        message: `Unsupported hub. Supported hubs: ${SUPPORTED_HUBS.join(", ")}`,
      });
    }

    const city = String(
      req.query.city || "bengaluru"
    ).trim().toLowerCase();

    const query = String(req.query.q || "").trim();

    const mode = String(req.query.mode || "")
      .trim()
      .toUpperCase();

    const limit = Math.min(
      200,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const offset = Math.max(
      0,
      Math.min(10000, Number(req.query.offset) || 0)
    );

    const type = String(req.query.type || "")
      .trim()
      .toUpperCase();

    if (
      mode &&
      !["ONLINE", "OFFLINE", "HYBRID"].includes(mode)
    ) {
      return res.status(400).json({
        success: false,
        message: "mode must be ONLINE, OFFLINE or HYBRID.",
      });
    }

    let listings;
    let metadata;
    let rateLimits;

    const cacheKey = JSON.stringify({
      hub: requestedHub || "all",
      city,
      query,
      mode,
    });

    const cacheIsValid =
      cache.data &&
      cache.expiresAt > Date.now() &&
      cache.data.cacheKey === cacheKey;

    if (cacheIsValid) {
      listings = cache.data.listings;
      metadata = cache.data.metadata;
      rateLimits = cache.data.rateLimits;
    } else {
      const hubs = requestedHub
        ? [requestedHub]
        : SUPPORTED_HUBS;

      const collected = [];
      metadata = [];
      rateLimits = [];

      for (const hub of hubs) {
        const params = {
          hub,
          limit: 200,
        };

        if (city) params.city = city;
        if (query) params.q = query;
        if (mode) params.mode = mode;

        const result = await brabbleRequest(params);

        const hubListings = Array.isArray(result.data.listings)
          ? result.data.listings
          : [];

        collected.push(...hubListings);

        metadata.push({
          hub,
          total: result.data.total ?? hubListings.length,
          count: result.data.count ?? hubListings.length,
          refreshedAt: result.data.refreshedAt || null,
          origin: result.data.origin || null,
          attribution: result.data.attribution || "",
        });

        rateLimits.push(result.rateLimit);
      }

      const uniqueListings = new Map();

      for (const rawListing of collected) {
        const listing = normalizeListing(rawListing);

        if (!listing) continue;

        if (!uniqueListings.has(listing.id)) {
          uniqueListings.set(listing.id, listing);
        }
      }

      listings = Array.from(uniqueListings.values());

      listings.sort(
        (a, b) =>
          getDeadlineTimestamp(a) - getDeadlineTimestamp(b)
      );

      cache = {
        data: {
          cacheKey,
          listings,
          metadata,
          rateLimits,
        },
        expiresAt: Date.now() + CACHE_DURATION,
      };
    }

    // Optional exact type filter.
    if (type) {
      listings = listings.filter(
        (listing) => listing.type.toUpperCase() === type
      );
    }

    const total = listings.length;

    const paginatedListings = listings.slice(
      offset,
      offset + limit
    );

    return res.json({
      success: true,
      provider: "Brabble",
      category: "Technical events",
      location: city || "All locations",
      count: paginatedListings.length,
      total,
      limit,
      offset,
      hasMore: offset + limit < total,
      listings: paginatedListings,
      metadata,
      rateLimits,
      cached: cacheIsValid,
      attribution:
        "Technical event listings provided by Brabble.ai. Registration takes place on the original organiser's platform.",
      docs: "https://brabble.ai/docs",
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to fetch technical events from Brabble."
    );
  }
});

export default router;
