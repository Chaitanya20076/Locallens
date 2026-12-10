
import express from "express";
import { auth, db } from "../config/firebase.js";

const router = express.Router();

const SARVAM_API_KEY = process.env.SARVAM_API_KEY;
const SARVAM_MODEL = process.env.SARVAM_MODEL || "sarvam-105b";
const SARVAM_URL =
  process.env.SARVAM_CHAT_URL ||
  "https://api.sarvam.ai/v1/chat/completions";

const SCRAPPA_BASE_URL = "https://scrappa.co/api";
const BRABBLE_BASE_URL = "https://brabble.ai/api";

const BENGALURU = {
  lat: 12.9716,
  lon: 77.5946,
  city: "Bengaluru",
  state: "Karnataka",
  country: "IN",
};

const NAVIGATION = {
  events: { label: "Explore events", path: "/events" },
  teammate: { label: "Find teammates", path: "/teammate" },
  hostedEvents: {
    label: "View hosted events",
    path: "/dashboard/hosted-events",
  },
  hostEvent: { label: "Host an event", path: "/host" },
  terms: { label: "Terms & Conditions", path: "/terms" },
  privacy: { label: "Privacy Policy", path: "/privacy" },
  profile: { label: "Open my profile", path: "/dashboard/profile" },
  dashboard: { label: "Open dashboard", path: "/dashboard" },
  about: { label: "About LocalLens", path: "/about" },
  contact: { label: "Contact LocalLens", path: "/contact" },
};

function cleanText(value, max = 1500) {
  return typeof value === "string"
    ? value.trim().slice(0, max)
    : "";
}

function safeUrl(value) {
  if (typeof value !== "string") return "";

  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol)
      ? url.toString()
      : "";
  } catch {
    return "";
  }
}

// ==========================================
// FIREBASE AUTHENTICATION
// ==========================================

async function verifyFirebaseUser(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.match(/^Bearer\s+(.+)$/i)?.[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Firebase authentication token required.",
      });
    }

    const decoded = await auth.verifyIdToken(token);

    req.user = {
      uid: decoded.uid,
      email: decoded.email || null,
    };

    next();
  } catch (error) {
    console.error("[AI Guide] Authentication error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Your session is invalid. Please sign in again.",
    });
  }
}

// ==========================================
// NAVIGATION INTENT
// ==========================================

function detectNavigation(message) {
  const text = message.toLowerCase();

  if (/terms|terms and conditions|t&c/.test(text)) return "terms";
  if (/privacy policy|privacy/.test(text)) return "privacy";

  if (/hosted events|my hosted events|events i hosted/.test(text)) {
    return "hostedEvents";
  }

  if (/host an event|create an event|publish an event/.test(text)) {
    return "hostEvent";
  }

  if (/teammate|team mate|event buddy|find a team/.test(text)) {
    return "teammate";
  }

  if (/profile|my account/.test(text)) return "profile";
  if (/dashboard/.test(text)) return "dashboard";

  if (/about locallens|what is locallens/.test(text)) return "about";
  if (/contact|support/.test(text)) return "contact";

  if (/events|event listings|browse events|discover events/.test(text)) {
    return "events";
  }

  return null;
}

// ==========================================
// EVENT INTENT + ID EXTRACTION
// ==========================================

const EVENT_INTENT_PATTERN = /\bevent\b|\bhackathon\b|\bworkshop\b|\bconference\b|\bcompetition\b|\bcoding contest\b|\bmeetup\b|\bfestival\b|\btech events?\b|\bupcoming events?\b|\bfind events?\b|\bdiscover events?\b|ಹ್ಯಾಕಥಾನ್|ಹ್ಯಾಕಥಾನ್|ಕಾರ್ಯಕ್ರಮ|ಈವೆಂಟ್|ಕಾರ್ಯಾಗಾರ|ಸಮ್ಮೇಳನ|ಟೆಕ್ ಕಾರ್ಯಕ್ರಮ|హ్యాకథాన్|ఈవెంట్|కార్యక్రమం|వర్క్.?షాప్|సదస్సు|టెక్ ఈవెంట్|हैकाथॉन|इवेंट|कार्यक्रम|वर्कशॉप|सम्मेलन|टेक इवेंट|कार्यक्रमों|हैकाथॉन|ஹேக்கத்தான்|நிகழ்வு|நிகழ்வுகள்|பட்டறை|தொழில்நுட்ப நிகழ்வுகள்|ഹാക്കത്തോൺ|ഇവന്റ്|പരിപാടി|വർക്ക്.?ഷോപ്പ്|হ্যাকাথন|ইভেন্ট|অনুষ্ঠান|ওয়ার্কশপ|ટેક ઇવેન્ટ|હેકાથોન|કાર્યક્રમ|વર્કશોપ|ਹੈਕਾਥਨ|ਇਵੈਂਟ|ਪ੍ਰੋਗਰਾਮ|ورکشاپ|ہیکاتھون|تقریب|नेपाली|ह्याकाथन|कार्यक्रम/i;

function isEventQuery(message, suppliedId) {
  if (suppliedId) return true;
  return EVENT_INTENT_PATTERN.test(String(message || ""));
}

function normalizeEventSearchQuery(message) {
  const text = String(message || "").toLowerCase();
  // Convert common multilingual event intents into provider-friendly English search terms.
  if (/hackathon|ಹ್ಯಾಕಥಾನ್|హ్యాకథాన్|हैकाथॉन|ஹேக்கத்தான்|ഹാക്കത്തോൺ|হ্যাকাথন|હેકાથોન|ਹੈਕਾਥਨ|ہیکاتھون|ह्याकथन/.test(text)) {
    return "technology hackathon coding developer startup events";
  }
  if (/workshop|ಕಾರ್ಯಾಗಾರ|వర్క్|वर्कशॉप|பட்டறை|വർക്ക്|ওয়ার্কশপ|વર્કશોપ/.test(text)) {
    return "technology workshop developer programming events";
  }
  if (/conference|ಸಮ್ಮೇಳನ|సదస్సు|सम्मेलन|மாநாடு|സമ്മേളനം|সম্মেলন/.test(text)) {
    return "technology conference developer events";
  }
  if (/tech|ತಂತ್ರಜ್ಞಾನ|టెక్|तकनीकी|தொழில்நுட்ப|ടെക്|প্রযুক্তি|ટેક|ਟੈਕ/.test(text)) {
    return "technology startup developer community events";
  }
  return "technology events hackathons workshops meetups";
}

const LANGUAGE_NAMES = {
  en: "English", hi: "Hindi", kn: "Kannada", te: "Telugu", ta: "Tamil",
  ml: "Malayalam", mr: "Marathi", bn: "Bengali", gu: "Gujarati",
  pa: "Punjabi", or: "Odia", as: "Assamese", ur: "Urdu", ne: "Nepali",
  sa: "Sanskrit", kok: "Konkani", ks: "Kashmiri", sd: "Sindhi",
  mai: "Maithili", doi: "Dogri", mni: "Manipuri", sat: "Santali"
};

function resolveLanguage(requestedLanguage, message) {
  const requested = String(requestedLanguage || "auto").toLowerCase();
  if (requested !== "auto" && LANGUAGE_NAMES[requested]) return requested;

  const text = String(message || "");
  const scriptChecks = [
    ["kn", /[\u0C80-\u0CFF]/],
    ["te", /[\u0C00-\u0C7F]/],
    ["ta", /[\u0B80-\u0BFF]/],
    ["ml", /[\u0D00-\u0D7F]/],
    ["hi", /[\u0900-\u097F]/],
    ["bn", /[\u0980-\u09FF]/],
    ["gu", /[\u0A80-\u0AFF]/],
    ["pa", /[\u0A00-\u0A7F]/],
    ["or", /[\u0B00-\u0B7F]/],
    ["ur", /[\u0600-\u06FF]/],
  ];

  return scriptChecks.find(([, pattern]) => pattern.test(text))?.[0] || "en";
}

function extractEventId(message, suppliedId) {
  if (suppliedId) {
    return cleanText(suppliedId, 180);
  }

  const patterns = [
    /\bevent\s*(?:id|#)\s*[:\-]?\s*([A-Za-z0-9_-]{5,180})/i,
    /\b(?:id|#)\s*[:\-]?\s*([A-Za-z0-9_-]{8,180})/i,
  ];

  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match?.[1]) return match[1];
  }

  return null;
}

// ==========================================
// LOCAL EVENT LOOKUP
// ==========================================

function getPublicEvent(id, raw) {
  const basics = raw.basics || {};
  const schedule = raw.schedule || {};
  const location = raw.location || {};
  const organiser = raw.organiser || {};
  const registration = raw.registration || {};

  return {
    id: String(id),
    source: "LocalLens",
    title: cleanText(basics.title || raw.title || raw.name, 250),
    description: cleanText(
      basics.description || raw.description,
      2000
    ),
    category: cleanText(
      basics.category || raw.category || raw.type,
      100
    ),
    date: cleanText(
      schedule.date || schedule.startDate || raw.date,
      100
    ),
    startTime: cleanText(
      schedule.startTime || raw.startTime,
      80
    ),
    endTime: cleanText(
      schedule.endTime || raw.endTime,
      80
    ),
    location: cleanText(
      location.venueName ||
        location.address ||
        location.city ||
        raw.venue ||
        raw.city,
      250
    ),
    organiser: cleanText(
      organiser.name || raw.organiserName,
      150
    ),
    registrationDeadline: cleanText(
      registration.deadline,
      100
    ),
    website: safeUrl(raw.website || raw.eventUrl),
    eventUrl: `/events/local/${encodeURIComponent(String(id))}`,
  };
}

async function fetchLocalEvent(eventId) {
  const snapshot = await db
    .collection("events")
    .doc(eventId)
    .get();

  if (!snapshot.exists) return null;

  const data = snapshot.data() || {};

  if (
    data.status !== "published" ||
    data.moderationStatus !== "approved"
  ) {
    return null;
  }

  return getPublicEvent(snapshot.id, data);
}

async function searchLocalEvents(searchTerm) {
  const snapshot = await db
    .collection("events")
    .where("status", "==", "published")
    .where("moderationStatus", "==", "approved")
    .limit(200)
    .get();

  const terms = searchTerm.toLowerCase().split(/\s+/).filter((word) => word.length > 2);

  return snapshot.docs
    .map((doc) => getPublicEvent(doc.id, doc.data() || {}))
    .filter((event) => {
      const searchable = [
        event.id,
        event.title,
        event.description,
        event.category,
        event.location,
        event.organiser,
      ]
        .join(" ")
        .toLowerCase();

      return terms.some((term) => searchable.includes(term));
    })
    .map((event) => ({
      ...event,
      sourceRef: `locallens:${event.id}`,
    }));
}

// ==========================================
// SCRAPPA EVENT SEARCH
// ==========================================

async function searchScrappaEvents(searchTerm) {
  if (!process.env.SCRAPPA_API_KEY) {
    throw new Error("SCRAPPA_API_KEY is missing.");
  }

  const url = new URL(`${SCRAPPA_BASE_URL}/meetup/search`);

  const today = new Date();
  const future = new Date(today);
  future.setDate(future.getDate() + 30);

  const dateFrom = today.toISOString().slice(0, 10);
  const dateTo = future.toISOString().slice(0, 10);

  const params = {
    query: searchTerm.slice(0, 100),
    lat: BENGALURU.lat,
    lon: BENGALURU.lon,
    city: BENGALURU.city,
    state: BENGALURU.state,
    country: BENGALURU.country,
    radius: 25,
    date_from: dateFrom,
    date_to: dateTo,
    event_type: "PHYSICAL",
    page_size: 40,
  };

  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, String(value));
  });

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "X-API-KEY": process.env.SCRAPPA_API_KEY,
    },
    signal: AbortSignal.timeout(25000),
  });

  const data = await response.json();

  if (!response.ok || data.success === false) {
    throw new Error("Scrappa event search failed.");
  }

  const events = Array.isArray(data.data?.results)
    ? data.data.results
    : [];

  return events
    .map((raw) => {
      const id = String(raw.id || raw.eventId || raw.eventUrl || "");
      const title = cleanText(raw.title || raw.name, 250);
      const eventUrl = safeUrl(
        raw.eventUrl || raw.url || raw.link
      );

      if (!id || !title || !eventUrl) return null;

      return {
        id,
        source: "Scrappa",
        sourceRef: `scrappa:${id}`,
        title,
        description: cleanText(
          raw.description || raw.summary,
          1500
        ),
        category: cleanText(raw.category || raw.type, 100),
        date: cleanText(
          raw.date || raw.startDate || raw.startTime,
          100
        ),
        location: cleanText(
          raw.venue?.name ||
            raw.venue?.city ||
            raw.city ||
            raw.location,
          250
        ),
        organiser: cleanText(
          raw.organiser || raw.organizer || raw.host,
          150
        ),
        eventUrl,
      };
    })
    .filter(Boolean);
}

// ==========================================
// BRABBLE EVENT SEARCH
// ==========================================

async function searchBrabbleEvents(searchTerm) {
  if (!process.env.BRABBLE_API_KEY) {
    throw new Error("BRABBLE_API_KEY is missing.");
  }

  const url = new URL(`${BRABBLE_BASE_URL}/listings`);

  url.searchParams.set("city", "bengaluru");
  url.searchParams.set("q", searchTerm.slice(0, 100));
  url.searchParams.set("limit", "200");

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "x-api-key": process.env.BRABBLE_API_KEY,
    },
    signal: AbortSignal.timeout(25000),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error("Brabble event search failed.");
  }

  const listings = Array.isArray(data.listings)
    ? data.listings
    : [];

  return listings
    .map((raw) => {
      const id = String(raw.id || "");
      const title = cleanText(raw.title, 250);
      const eventUrl = safeUrl(raw.url || raw.shareUrl);

      if (!id || !title || !eventUrl) return null;

      return {
        id,
        source: "Brabble",
        sourceRef: `brabble:${id}`,
        title,
        description: cleanText(
          [
            raw.organiser,
            raw.type,
            raw.kind,
            raw.platform,
            raw.team,
            raw.eligibility?.join?.(" "),
          ]
            .filter(Boolean)
            .join(". "),
          1500
        ),
        category: cleanText(
          raw.type || raw.kind,
          100
        ),
        date: cleanText(raw.deadline, 100),
        location: cleanText(
          raw.city || raw.mode,
          250
        ),
        organiser: cleanText(raw.organiser, 150),
        registrationDeadline: cleanText(
          raw.deadline,
          100
        ),
        eventUrl,
      };
    })
    .filter(Boolean);
}

// ==========================================
// SEARCH ALL EVENT SOURCES
// ==========================================

async function searchAllEvents(searchTerm) {
  const results = [];
  const failures = [];

  const searches = await Promise.allSettled([
    searchLocalEvents(searchTerm),
    searchScrappaEvents(searchTerm),
    searchBrabbleEvents(searchTerm),
  ]);

  const sourceNames = ["LocalLens", "Scrappa", "Brabble"];

  searches.forEach((result, index) => {
    if (result.status === "fulfilled") {
      results.push(...result.value);
    } else {
      console.error(
        `[AI Guide] ${sourceNames[index]} search failed:`,
        result.reason?.message
      );

      failures.push(sourceNames[index]);
    }
  });

  // Keep source-specific IDs separate.
  const unique = new Map();

  for (const event of results) {
    if (event.sourceRef) {
      unique.set(event.sourceRef, event);
    }
  }

  return {
    events: Array.from(unique.values()),
    failures,
  };
}

// ==========================================
// SARVAM API
// ==========================================

function parseSarvamResponse(content) {
  if (typeof content !== "string") return content;

  const cleaned = content
    .replace(/^```json\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  return JSON.parse(cleaned);
}

async function askSarvam(message, history, candidates = [], language = "en") {
  if (!SARVAM_API_KEY) {
    throw new Error("SARVAM_API_KEY is missing.");
  }

  const languageName = LANGUAGE_NAMES[language] || "English";
  const systemPrompt = `
You are AI Guide, the official chatbot of LocalLens.

MANDATORY RESPONSE LANGUAGE: ${languageName}. Write the entire user-facing reply in ${languageName}, including greetings, explanations, clarification questions and event summaries. Do not switch to English unless the selected language is English. Keep proper names, URLs, event titles and technical product names unchanged where appropriate. JSON keys must remain English, but the value of "reply" must be in ${languageName}.

LocalLens is an event discovery and community platform.

Features:
- Discover events from LocalLens, Scrappa and Brabble.
- Find teammates and event buddies.
- Host events.
- View hosted events.
- Manage user profiles.
- Terms and Conditions.
- Privacy Policy.

RULES:
1. Answer in friendly, simple language.
2. Never invent website features.
3. Never invent event information.
4. Only use verified event candidates supplied to you.
5. Never invent event IDs, URLs, dates, locations or organisers.
6. Never claim to register a user or perform payments.
7. If multiple events are equally likely, do not guess.
8. If no event matches, explain that no matching event was found.
9. For normal website questions, answer helpfully.
10. Return valid JSON only.

When event candidates are supplied:
- Match the user's request to the most relevant event.
- Select only an exact sourceRef from the supplied candidates.
- If no suitable match exists, use null.
- If multiple candidates are genuinely ambiguous, use null.
- Never create your own sourceRef.

Return this JSON structure:
{
  "reply": "Your answer",
  "actionKey": "events",
  "selectedEventRef": null
}

Valid actionKey values:
events, teammate, hostedEvents, hostEvent,
terms, privacy, profile, dashboard, about, contact, none.

For event selection, selectedEventRef must exactly match a supplied candidate.
`;

  const messages = [
    {
      role: "system",
      content: systemPrompt,
    },
    {
      role: "system",
      content:
        "Verified event candidates:\n" +
        JSON.stringify(candidates),
    },
    ...history,
    {
      role: "user",
      content: message,
    },
  ];

  const response = await fetch(SARVAM_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-subscription-key": SARVAM_API_KEY,
    },
    body: JSON.stringify({
      model: SARVAM_MODEL,
      messages,
      temperature: 0.2,
      max_tokens: 1000,
      response_format: {
        type: "json_object",
      },
    }),
    signal: AbortSignal.timeout(35000),
  });

  const data = await response.json();

  if (!response.ok) {
    console.error("[AI Guide] Sarvam error:", data);
    throw new Error("Sarvam API request failed.");
  }

  const content = data?.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("Sarvam returned an empty response.");
  }

  return parseSarvamResponse(content);
}

// ==========================================
// HEALTH CHECK
// ==========================================

router.get("/health", (req, res) => {
  res.json({
    success: true,
    service: "LocalLens AI Guide",
    sarvamConfigured: Boolean(SARVAM_API_KEY),
    scrappaConfigured: Boolean(process.env.SCRAPPA_API_KEY),
    brabbleConfigured: Boolean(process.env.BRABBLE_API_KEY),
  });
});

// ==========================================
// CHAT ENDPOINT
// POST /api/ai-guide/chat
// ==========================================

router.post("/chat", verifyFirebaseUser, async (req, res) => {
  try {
    const message = cleanText(req.body?.message, 2000);
    const language = resolveLanguage(req.body?.language, req.body?.message);

    if (!message) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message.",
      });
    }

    const history = Array.isArray(req.body?.history)
      ? req.body.history
          .slice(-8)
          .filter(
            (item) =>
              item &&
              ["user", "assistant"].includes(item.role) &&
              typeof item.content === "string"
          )
          .map((item) => ({
            role: item.role,
            content: cleanText(item.content, 1200),
          }))
      : [];

    const suppliedEventId = cleanText(req.body?.eventId, 180);
    const eventId = extractEventId(message, suppliedEventId);

    const navigationKey = detectNavigation(message);

    // Explicit LocalLens event ID lookup.
    // Never treat an external provider ID as a Firestore ID.
    if (eventId) {
      const localEvent = await fetchLocalEvent(eventId);

      if (localEvent) {
        const result = await askSarvam(
          message,
          history,
          [localEvent],
          language
        );

        return res.json({
          success: true,
          reply: cleanText(
            result.reply ||
              `I found ${localEvent.title} on LocalLens.`,
            2500
          ),
          actions: [
            {
              type: "navigate",
              label: "View event details",
              path: localEvent.eventUrl,
            },
          ],
          event: localEvent,
          meta: {
            provider: "Sarvam",
            model: SARVAM_MODEL,
            source: "LocalLens",
          },
        });
      }
    }

    // Website navigation questions.
    if (navigationKey && !isEventQuery(message)) {
      const nav = NAVIGATION[navigationKey];

      const result = await askSarvam(message, history, [], language);

      return res.json({
        success: true,
        reply: cleanText(
          result.reply || `You can find that here: ${nav.label}.`,
          2500
        ),
        actions: [
          {
            type: "navigate",
            label: nav.label,
            path: nav.path,
          },
        ],
        event: null,
        meta: {
          provider: "Sarvam",
          model: SARVAM_MODEL,
        },
      });
    }

    // Search across all three event sources.
    if (isEventQuery(message, suppliedEventId)) {
      const searchTerm = normalizeEventSearchQuery(message);

      const searchResult = await searchAllEvents(
        searchTerm || "events"
      );

      const candidates = searchResult.events.slice(0, 60);

      if (candidates.length === 0) {
        const fallbackInstruction = searchResult.failures.length === 3
          ? "All event providers are currently unavailable. Politely explain this to the user and ask them to try again later."
          : "The event search completed but returned zero verified matching events. Explain that no matching event was found and suggest broadening the search. Do not invent any events.";
        const localized = await askSarvam(
          `${fallbackInstruction} User's original request: ${message}`,
          history,
          [],
          language
        );

        return res.json({
          success: true,
          reply: cleanText(localized.reply || localized.message, 2500),
          actions: [{ type: "navigate", label: "Explore all events", path: "/events" }],
          event: null,
          meta: { provider: "Sarvam", sourcesUnavailable: searchResult.failures },
        });
      }

      const result = await askSarvam(
        message,
        history,
        candidates,
        language
      );

      const selectedEvent = candidates.find(
        (event) =>
          event.sourceRef === result.selectedEventRef
      );

      if (!selectedEvent) {
        // Broad discovery requests should show the verified matches rather than
        // forcing the user to name one exact event. The cards are sourced only
        // from LocalLens, Scrappa and Brabble search results.
        const visibleEvents = candidates.slice(0, 10);
        const discoveryReply = result.reply ||
          (language === "kn"
            ? `ನಿಮ್ಮ ಹುಡುಕಾಟಕ್ಕೆ ${candidates.length} ಕಾರ್ಯಕ್ರಮಗಳು ಕಂಡುಬಂದಿವೆ. ವಿವರಗಳನ್ನು ಕೆಳಗೆ ನೋಡಿ.`
            : language === "hi"
              ? `आपकी खोज के लिए ${candidates.length} कार्यक्रम मिले। विवरण नीचे देखें।`
              : language === "te"
                ? `మీ శోధనకు ${candidates.length} కార్యక్రమాలు దొరికాయి. వివరాలు క్రింద చూడండి.`
                : language === "ta"
                  ? `உங்கள் தேடலுக்கு ${candidates.length} நிகழ்வுகள் கிடைத்துள்ளன. விவரங்களை கீழே பார்க்கவும்.`
                  : `I found ${candidates.length} possible events matching your search. Here are the available results.`);

        return res.json({
          success: true,
          reply: cleanText(discoveryReply, 2500),
          events: visibleEvents,
          actions: [
            {
              type: "navigate",
              label: language === "kn" ? "ಎಲ್ಲಾ ಕಾರ್ಯಕ್ರಮಗಳನ್ನು ನೋಡಿ" : "Explore all events",
              path: "/events",
            },
          ],
          event: null,
          meta: {
            provider: "Sarvam",
            candidatesFound: candidates.length,
            displayedEvents: visibleEvents.length,
            sourcesUnavailable: searchResult.failures,
          },
        });
      }

      const eventPath =
        selectedEvent.source === "LocalLens"
          ? selectedEvent.eventUrl
          : selectedEvent.eventUrl;

      return res.json({
        success: true,
        reply: cleanText(
          result.reply ||
            `I found ${selectedEvent.title} on ${selectedEvent.source}.`,
          2500
        ),
        actions: [
          {
            type: "navigate",
            label: "View event",
            path: eventPath,
            external: selectedEvent.source !== "LocalLens",
          },
        ],
        event: selectedEvent,
        meta: {
          provider: "Sarvam",
          model: SARVAM_MODEL,
          source: selectedEvent.source,
          candidatesFound: candidates.length,
          sourcesUnavailable: searchResult.failures,
        },
      });
    }

    // General LocalLens questions.
    const result = await askSarvam(message, history, [], language);

    const reply = cleanText(
      result.reply || result.message,
      2500
    );

    if (!reply) {
      throw new Error("Sarvam returned an invalid reply.");
    }

    const actionKey =
      navigationKey || result.actionKey;

    const nav = NAVIGATION[actionKey];

    return res.json({
      success: true,
      reply,
      actions: nav
        ? [
            {
              type: "navigate",
              label: nav.label,
              path: nav.path,
            },
          ]
        : [],
      event: null,
      meta: {
        provider: "Sarvam",
        model: SARVAM_MODEL,
      },
    });
  } catch (error) {
    console.error("[AI Guide] Error:", error.message);

    return res.status(500).json({
      success: false,
      message:
        "AI Guide is temporarily unavailable. Please try again.",
    });
  }
});

export default router;
