
import express from "express";

const router = express.Router();

const SCRAPPA_BASE_URL = "https://scrappa.co/api";

const BENGALURU = {
  lat: 12.9716,
  lon: 77.5946,
  city: "Bengaluru",
  state: "Karnataka",
  country: "IN",
};

const TECHNICAL_KEYWORDS = [
  /\btech(?:nology)?\b/i,
  /\btechnical\b/i,
  /\bhackathon\b/i,
  /\bcoding\b/i,
  /\bprogramming\b/i,
  /\bsoftware\b/i,
  /\bdeveloper(?:s)?\b/i,
  /\bweb development\b/i,
  /\bapp development\b/i,
  /\bartificial intelligence\b/i,
  /\bmachine learning\b/i,
  /\bdeep learning\b/i,
  /\bdata science\b/i,
  /\bcloud computing\b/i,
  /\bcyber ?security\b/i,
  /\bblockchain\b/i,
  /\bdevops\b/i,
  /\bcomputer science\b/i,
  /\bIT conference\b/i,
  /\btech conference\b/i,
  /\btech meetup\b/i,
  /\bdeveloper meetup\b/i,
  /\brobotics\b/i,
  /\bembedded systems\b/i,
  /\bIoT\b/i,
  /\bsoftware engineering\b/i,
  /\bUI\/UX design\b/i,
];

function isNonTechnicalEvent(event) {
  const title = String(event?.title || "");
  const groupName = String(event?.group?.name || "");
  const category = String(
    event?.category?.name || event?.category || ""
  );

  const searchableText = `${title} ${groupName} ${category}`;

  return !TECHNICAL_KEYWORDS.some((pattern) =>
    pattern.test(searchableText)
  );
}

function getDateString(date) {
  return date.toISOString().slice(0, 10);
}

function getDefaultDateRange() {
  const today = new Date();
  const future = new Date(today);

  future.setDate(future.getDate() + 30);

  return {
    date_from: getDateString(today),
    date_to: getDateString(future),
  };
}

function getString(value, fallback) {
  const result = String(value ?? "").trim();
  return result || fallback;
}

function getNumber(value, fallback) {
  const result = Number(value);
  return Number.isFinite(result) ? result : fallback;
}

async function scrappaRequest(endpoint, params = {}) {
  const apiKey = process.env.SCRAPPA_API_KEY;

  if (!apiKey) {
    throw new Error(
      "SCRAPPA_API_KEY is missing from the backend .env file."
    );
  }

  const url = new URL(`${SCRAPPA_BASE_URL}${endpoint}`);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  });

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
      "X-API-KEY": apiKey,
    },
    signal: AbortSignal.timeout(25000),
  });

  const responseText = await response.text();

  let result;

  try {
    result = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error(
      `Scrappa returned invalid JSON (HTTP ${response.status}).`
    );
  }

  if (!response.ok) {
    console.error("Scrappa API error:", {
      status: response.status,
      response: result,
    });

    const errorMessage =
      result.message ||
      result.error?.message ||
      result.error?.code ||
      `Scrappa request failed with HTTP ${response.status}.`;

    const error = new Error(errorMessage);
    error.statusCode = response.status;
    throw error;
  }

  if (result.success === false) {
    throw new Error(
      result.error?.message ||
      result.error?.code ||
      result.message ||
      "Scrappa could not complete the request."
    );
  }

  return result;
}

function sendError(res, error, fallbackMessage) {
  console.error(fallbackMessage, error);

  return res.status(error.statusCode || 503).json({
    success: false,
    message: error.message || fallbackMessage,
  });
}

router.get("/health", (req, res) => {
  res.json({
    success: true,
    provider: "Scrappa Meetup API",
    configured: Boolean(process.env.SCRAPPA_API_KEY),
    message: process.env.SCRAPPA_API_KEY
      ? "Scrappa API key is configured."
      : "Add SCRAPPA_API_KEY to your backend .env file.",
  });
});

router.get("/places", async (req, res) => {
  try {
    const query = String(req.query.q || "Bengaluru").trim();

    if (!query || query.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid city or place name.",
      });
    }

    const result = await scrappaRequest("/meetup/places", {
      q: query,
    });

    return res.json({
      success: true,
      provider: "Scrappa",
      city: query,
      results: result.data?.results || [],
      meta: result.meta || {},
    });
  } catch (error) {
    return sendError(res, error, "Unable to resolve the location.");
  }
});

router.get("/categories", async (req, res) => {
  try {
    const result = await scrappaRequest("/meetup/categories");

    return res.json({
      success: true,
      provider: "Scrappa",
      results: result.data?.results || [],
      total_results: result.data?.total_results || 0,
      meta: result.meta || {},
    });
  } catch (error) {
    return sendError(res, error, "Unable to fetch categories.");
  }
});

/*
  GET /search

  Supports:
  query, lat, lon, city, state, country,
  date_from, date_to, radius, page_size,
  event_type, cursor

  Scrappa results are filtered to non-technical events.
*/
router.get("/search", async (req, res) => {
  try {
    const query = String(req.query.query || "music").trim();

    if (!query || query.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid event search query.",
      });
    }

    const dates = getDefaultDateRange();

    const dateFrom = String(
      req.query.date_from || dates.date_from
    );

    const dateTo = String(
      req.query.date_to || dates.date_to
    );

    const validDate = /^\d{4}-\d{2}-\d{2}$/;

    if (!validDate.test(dateFrom) || !validDate.test(dateTo)) {
      return res.status(400).json({
        success: false,
        message: "Dates must use YYYY-MM-DD format.",
      });
    }

    if (dateTo < dateFrom) {
      return res.status(400).json({
        success: false,
        message: "End date must be after the start date.",
      });
    }

    const pageSize = Math.min(
      40,
      Math.max(1, Number(req.query.page_size) || 20)
    );

    const radius = Math.min(
      100,
      Math.max(1, Number(req.query.radius) || 25)
    );

    const eventType = String(
      req.query.event_type || "PHYSICAL"
    ).toUpperCase();

    if (!["PHYSICAL", "ONLINE", "HYBRID"].includes(eventType)) {
      return res.status(400).json({
        success: false,
        message: "event_type must be PHYSICAL, ONLINE or HYBRID.",
      });
    }

    const lat = getNumber(req.query.lat, BENGALURU.lat);
    const lon = getNumber(req.query.lon, BENGALURU.lon);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid latitude or longitude.",
      });
    }

    const city = getString(req.query.city, BENGALURU.city);
    const state = getString(req.query.state, BENGALURU.state);
    const country = getString(req.query.country, BENGALURU.country);

    const cursor = String(req.query.cursor || "").trim();

    const result = await scrappaRequest("/meetup/search", {
      query,
      lat,
      lon,
      city,
      state,
      country,
      radius,
      date_from: dateFrom,
      date_to: dateTo,
      event_type: eventType,
      page_size: pageSize,
      cursor: cursor || undefined,
    });

    const rawEvents = result.data?.results || [];

    const events = rawEvents.filter(
      (event) =>
        event &&
        !event.isCancelled &&
        event.status !== "CANCELLED" &&
        isNonTechnicalEvent(event)
    );

    return res.json({
      success: true,
      provider: "Scrappa Meetup API",
      location: {
        lat,
        lon,
        city,
        state,
        country,
      },
      search: {
        query,
        date_from: dateFrom,
        date_to: dateTo,
        radius,
        event_type: eventType,
      },
      count: events.length,
      raw_count: rawEvents.length,
      filtered_out: rawEvents.length - events.length,
      pagination: result.data?.pagination || null,
      events,
      meta: result.meta || {},
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to fetch events from Scrappa."
    );
  }
});

export default router;
