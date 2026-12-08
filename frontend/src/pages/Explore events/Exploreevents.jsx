import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import {
  CalendarDays,
  Clock3,
  MapPin,
  Ticket,
  ExternalLink,
  Search,
  SlidersHorizontal,
  Sparkles,
  MapPinned,
  LoaderCircle,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import { db } from "../../firebase";
import "./Exploreevents.css";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
).replace(/\/$/, "");

const DEFAULT_REGION = {
  name: "Bengaluru, India",
  city: "Bengaluru",
  state: "Karnataka",
  country: "IN",
  lat: 12.970000267028809,
  lon: 77.58999633789062,
};

const CATEGORIES = ["ALL", "Technical", "Non technical"];
const EVENTS_PER_PAGE = 30;

/* =========================================
   COMMON HELPERS
========================================= */

async function fetchJSON(url) {
  const response = await fetch(url);
  const responseText = await response.text();

  let data;

  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error(
      `Invalid server response (${response.status}).`
    );
  }

  if (!response.ok || data.success === false) {
    throw new Error(
      data.message ||
      data.error ||
      `Request failed (${response.status}).`
    );
  }

  return data;
}

function formatDate(value) {
  if (!value) return "Date to be announced";

  let date;

  if (typeof value?.toDate === "function") {
    date = value.toDate();
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    const [year, month, day] = String(value).split("-").map(Number);
    date = new Date(year, month - 1, day);
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) {
    return "Date to be announced";
  }

  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTime(value) {
  if (!value) return "";

  if (/^\d{2}:\d{2}$/.test(String(value))) {
    const [hours, minutes] = value.split(":").map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);

    return date.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function cleanDescription(description = "") {
  return String(description)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_#`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function formatMoney(value, currency = "INR") {
  if (value === "" || value == null) return "Not specified";

  const amount = Number(value);

  if (!Number.isFinite(amount)) return String(value);

  if (amount === 0) return "Free";

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

function getEventDate(event) {
  return (
    event.dateTime ||
    event.schedule?.startDate ||
    event.deadline ||
    null
  );
}

function getEventLocation(event) {
  return (
    event.venue?.name ||
    event.location?.venueName ||
    event.location?.city ||
    event.city ||
    "Location to be announced"
  );
}

function isTechnicalCategory(value = "") {
  const text = String(value).toLowerCase();

  return [
    "technology",
    "technical",
    "tech",
    "hackathon",
    "coding",
    "programming",
    "developer",
    "software",
    "ai",
    "artificial intelligence",
    "machine learning",
    "robotics",
    "cyber",
    "data science",
    "computer",
    "it ",
  ].some((keyword) => text.includes(keyword));
}

function getLocalCategory(event) {
  const basics = event.basics || {};

  const categoryText = [
    event.category,
    basics.category,
    basics.subcategory,
    basics.eventType,
    basics.title,
    ...(Array.isArray(basics.tags)
      ? basics.tags
      : String(basics.tags || "").split(",")),
  ].join(" ");

  return isTechnicalCategory(categoryText)
    ? "Technical"
    : "Non technical";
}

/* =========================================
   NORMALIZE SCRAPPA EVENTS
========================================= */

function normalizeScrappaEvent(event) {
  if (!event?.title || !event?.eventUrl) return null;

  return {
    id: String(event.id || event.eventUrl),
    source: "Scrappa",
    category: "Non technical",
    title: String(event.title).trim(),
    description: event.description || "",
    eventUrl: event.eventUrl,
    dateTime: event.dateTime || null,
    endTime: event.endTime || null,
    eventType: event.eventType || "PHYSICAL",
    feeSettings: event.feeSettings || null,
    featuredEventPhoto: event.featuredEventPhoto || {
      highResUrl: "",
    },
    venue: event.venue || {},
    city: event.venue?.city || "",
  };
}

/* =========================================
   NORMALIZE BRABBLE EVENTS
========================================= */

function normalizeBrabbleEvent(event) {
  if (!event?.title) return null;

  const prize = event.prize || {};

  return {
    id: String(event.id || event.url || event.title),
    source: "Brabble",
    category: "Technical",
    title: event.title,
    description:
      event.description ||
      `${event.type || "Technical event"} organised by ${
        event.organiser || "the event organiser"
      }.`,
    eventUrl: event.url || event.shareUrl || "",
    dateTime: event.deadline || null,
    endTime: null,
    eventType: event.mode || "PHYSICAL",
    feeSettings: {
      amount:
        event.fee?.amount ??
        (String(event.fee || "").toLowerCase() === "free" ? 0 : null),
      currency: "INR",
    },
    featuredEventPhoto: {
      highResUrl: event.image || event.banner || "",
    },
    venue: {
      name: event.city || "Location not specified",
      city: event.city || "",
    },
    organiser: event.organiser || "",
    platform: event.platform || "",
    prize: prize.label || "",
    prizeAmount: prize.inr || "",
    team: event.team || "",
    eligibility: event.eligibility || "",
    registered: event.registered ?? null,
    mode: event.mode || "",
    feeLabel:
      typeof event.fee === "string"
        ? event.fee
        : event.fee?.label || "",
  };
}

/* =========================================
   NORMALIZE LOCALLENS FIRESTORE EVENTS
========================================= */

function normalizeLocalEvent(snapshot) {
  const event = snapshot.data();

  // Only approved/published events are public.
  if (
    event.status !== "published" &&
    event.moderationStatus !== "approved"
  ) {
    return null;
  }

  const basics = event.basics || {};
  const schedule = event.schedule || {};
  const location = event.location || {};
  const media = event.media || {};
  const registration = event.registration || {};
  const organiser = event.organiser || {};

  const category = getLocalCategory(event);

  const gallery = String(media.galleryUrls || "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean);

  const image =
    media.coverImageUrl ||
    media.posterUrl ||
    gallery[0] ||
    "";

  return {
    id: snapshot.id,
    source: "LocalLens",
    isLocalLens: true,
    category,

    title: basics.title || event.title || "Untitled event",
    description: basics.description || event.description || "",
    tagline: basics.tagline || "",

    dateTime: schedule.startDate || null,
    endTime: schedule.endDate || null,
    startTime: schedule.startTime || "",
    finishTime: schedule.endTime || "",

    eventType: basics.format || event.format || "in_person",

    featuredEventPhoto: {
      highResUrl: image,
    },

    venue: {
      name: location.venueName || "",
      city: location.city || "",
      address: location.address || "",
    },

    city: location.city || "",
    format: basics.format || event.format || "in_person",

    feeSettings: {
      amount:
        registration.pricing === "paid"
          ? Number(registration.ticketPrice || 0)
          : 0,
      currency: "INR",
    },

    organiserName: organiser.name || "",
    organisationName: organiser.organisationName || "",
    eventData: event,
  };
}



function getPublicEventUrl(event) {
  if (event.source !== "LocalLens") return event.eventUrl || "";

  const raw = event.eventData || {};
  const registration = raw.registration || {};
  const basics = raw.basics || {};
  const candidates = [
    registration.registrationUrl,
    registration.externalUrl,
    registration.websiteUrl,
    basics.websiteUrl,
    basics.website,
    raw.websiteUrl,
    raw.eventUrl,
    raw.registrationUrl,
  ];

  return candidates.find((value) => /^https?:\/\//i.test(String(value || ""))) || "";
}

function ExploreEventCard({ event }) {
  const image = event.featuredEventPhoto?.highResUrl || "";
  const description = cleanDescription(event.description);
  const venue = getEventLocation(event);
  const localEventUrl = `/events/local/${event.id}`;
  const externalUrl = getPublicEventUrl(event);
  const isLocal = event.source === "LocalLens";
  const isOnline =
    String(event.eventType || "").toLowerCase() === "online";
  const isHybrid =
    String(event.eventType || "").toLowerCase() === "hybrid";
  const price =
    event.source === "Brabble"
      ? event.feeLabel || formatMoney(event.feeSettings?.amount)
      : formatMoney(event.feeSettings?.amount);

  return (
    <article className="pre-event-card">
      <div className="pre-event-image-wrap">
        {image ? (
          <img
            src={image}
            alt={event.title}
            className="pre-event-image"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <div className="pre-event-image-placeholder">
            <CalendarDays size={36} />
            <span>{isLocal ? "LocalLens event" : "Discover event"}</span>
          </div>
        )}
        <span className="pre-event-format">
          {isOnline ? "Online" : isHybrid ? "Hybrid" : "In person"}
        </span>
        <span className={`pre-event-source ${isLocal ? "is-local" : ""}`}>
          {isLocal ? <><Sparkles size={12} /> Hosted on LocalLens</> : `Via ${event.source}`}
        </span>
      </div>

      <div className="pre-event-content">
        <div className="pre-event-date">
          <CalendarDays size={15} />
          <span>{formatDate(getEventDate(event))}</span>
        </div>
        <h3>{event.title}</h3>
        <p className="pre-event-description">
          {description
            ? `${description.slice(0, 150)}${description.length > 150 ? "…" : ""}`
            : "Discover this event and visit its page for more information."}
        </p>

        <div className="pre-event-meta">
          <div title={venue}>
            <MapPin size={15} />
            <span>{venue}</span>
          </div>
          {(event.startTime || event.dateTime) && (
            <div>
              <Clock3 size={15} />
              <span>{event.startTime ? formatTime(event.startTime) : formatTime(event.dateTime)}</span>
            </div>
          )}
          <div>
            <Ticket size={15} />
            <span>{price}</span>
          </div>
        </div>

        {isLocal && !externalUrl ? (
          <Link to={localEventUrl} className="pre-event-view-button">
            View details <ArrowRight size={16} />
          </Link>
        ) : (
          <a
            href={externalUrl || event.eventUrl || "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="pre-event-view-button"
            onClick={(e) => {
              if (!(externalUrl || event.eventUrl)) e.preventDefault();
            }}
            aria-disabled={!(externalUrl || event.eventUrl)}
          >
            View details <ExternalLink size={15} />
          </a>
        )}
      </div>
    </article>
  );
}

export default function Exploreevents() {
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEvents = useCallback(async (term = "") => {
    setLoading(true);
    setError("");
    const results = [];
    const failures = [];

    // Scrappa: public events, using the same endpoint as the dashboard Events page.
    try {
      const params = new URLSearchParams({
        query: term.trim() || "events",
        lat: String(DEFAULT_REGION.lat),
        lon: String(DEFAULT_REGION.lon),
        city: DEFAULT_REGION.city,
        state: DEFAULT_REGION.state,
        country: DEFAULT_REGION.country,
        radius: "25",
        page_size: String(EVENTS_PER_PAGE),
        event_type: "PHYSICAL",
      });
      const data = await fetchJSON(`${API_BASE}/api/events/scrappa/search?${params}`);
      results.push(
        ...(data.events || [])
          .map(normalizeScrappaEvent)
          .filter(Boolean)
          .filter((event) => !event.isCancelled && event.status !== "CANCELLED")
      );
    } catch (err) {
      console.error("Scrappa events could not be loaded:", err);
      failures.push(`Scrappa: ${err.message}`);
    }

    // Brabble: technical events.
    try {
      const params = new URLSearchParams({ hub: "hackathons", limit: "100", offset: "0" });
      const data = await fetchJSON(`${API_BASE}/api/events/brabble/listings?${params}`);
      results.push(...(data.listings || []).map(normalizeBrabbleEvent).filter(Boolean));
    } catch (err) {
      console.error("Brabble events could not be loaded:", err);
      failures.push(`Brabble: ${err.message}`);
    }

    // LocalLens: only approved and published hosted events are public.
    try {
      const publishedQuery = query(
        collection(db, "events"),
        where("status", "==", "published"),
        where("moderationStatus", "==", "approved")
      );
      const snapshot = await getDocs(publishedQuery);
      results.push(...snapshot.docs.map(normalizeLocalEvent).filter(Boolean));
    } catch (err) {
      console.error("LocalLens hosted events could not be loaded:", err);
      failures.push(`LocalLens: ${err.message}`);
    }

    const uniqueEvents = Array.from(
      new Map(results.map((event) => [`${event.source}-${event.id}`, event])).values()
    );

    const cityFiltered = uniqueEvents.filter((event) => {
      if (event.source !== "LocalLens") return true;
      const city = event.city || "";
      return !city || city.toLowerCase().includes(DEFAULT_REGION.city.toLowerCase());
    });

    const normalizedTerm = term.trim().toLowerCase();
    const filtered = normalizedTerm
      ? cityFiltered.filter((event) => {
          const searchable = [
            event.title,
            event.description,
            event.category,
            event.venue?.name,
            event.venue?.city,
            event.city,
            event.organiser,
            event.organiserName,
            event.organisationName,
          ].join(" ").toLowerCase();
          return searchable.includes(normalizedTerm);
        })
      : cityFiltered;

    filtered.sort((a, b) => {
      const dateA = new Date(getEventDate(a) || "2999-01-01");
      const dateB = new Date(getEventDate(b) || "2999-01-01");
      return dateA - dateB;
    });

    setEvents(filtered);
    if (failures.length === 3) setError(failures.join(" | "));
    else if (failures.length) console.warn("Some public event sources failed:", failures);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadEvents("");
  }, [loadEvents]);

  const visibleEvents = useMemo(() => {
    if (activeCategory === "ALL") return events;
    return events.filter((event) => event.category === activeCategory);
  }, [events, activeCategory]);

  const submitSearch = (e) => {
    e.preventDefault();
    setSearchTerm(searchInput);
    loadEvents(searchInput);
  };

  return (
    <div className="pre-events-page">
      <main className="pre-events-main">
        <div className="pre-events-back-row">
          <Link to="/" className="pre-events-home-link">
            <ArrowRight size={15} className="pre-events-back-arrow" />
            Back to home
          </Link>
        </div>

        <section className="pre-events-hero">
          <div className="pre-events-hero-copy">
            <span className="pre-events-eyebrow"><Sparkles size={15} /> DISCOVER YOUR CITY</span>
            <h1>Explore what’s <span>happening.</span></h1>
            <p>
              Discover hackathons, workshops, festivals, meetups and community
              experiences happening around Bengaluru — all in one place.
            </p>
            <div className="pre-events-hero-note"><MapPinned size={16} /> Exploring Bengaluru, India</div>
          </div>
          <div className="pre-events-hero-art" aria-hidden="true">
            <div className="pre-events-art-orbit orbit-one" />
            <div className="pre-events-art-orbit orbit-two" />
            <div className="pre-events-art-pin"><MapPin size={54} /></div>
            <span className="art-dot dot-one" />
            <span className="art-dot dot-two" />
            <span className="art-dot dot-three" />
          </div>
        </section>

        <section className="pre-events-toolbar">
          <form className="pre-events-search" onSubmit={submitSearch}>
            <Search size={19} />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search events, hackathons, music, workshops..."
              aria-label="Search events"
            />
            <button type="submit" disabled={loading}>
              {loading ? <LoaderCircle size={17} className="pre-events-spin" /> : <Search size={17} />}
              Search
            </button>
          </form>
        </section>

        <section className="pre-events-listing">
          <div className="pre-events-listing-heading">
            <div>
              <span className="pre-events-section-kicker">THE CITY’S EVENT BOARD</span>
              <h2>Events around you</h2>
              <p>{loading ? "Finding events..." : `${visibleEvents.length} events found`}</p>
            </div>
            <span className="pre-events-sources">Brabble <i /> Scrappa <i /> LocalLens</span>
          </div>

          <div className="pre-events-tabs" role="tablist" aria-label="Filter events by category">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={activeCategory === category}
                className={activeCategory === category ? "active" : ""}
                onClick={() => setActiveCategory(category)}
              >
                {category === "ALL" && <SlidersHorizontal size={16} />}
                {category === "ALL" ? "All events" : category}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="pre-events-state">
              <LoaderCircle size={34} className="pre-events-spin" />
              <h3>Finding events around Bengaluru…</h3>
              <p>Gathering public listings and approved LocalLens events.</p>
            </div>
          ) : error ? (
            <div className="pre-events-state is-error">
              <AlertCircle size={32} />
              <h3>Couldn’t load events</h3>
              <p>{error}</p>
              <button type="button" onClick={() => loadEvents(searchTerm)}>Try again</button>
            </div>
          ) : visibleEvents.length === 0 ? (
            <div className="pre-events-state">
              <CalendarDays size={34} />
              <h3>No events found</h3>
              <p>Try another search term or switch to All events.</p>
              <button type="button" onClick={() => {
                setSearchInput("");
                setSearchTerm("");
                setActiveCategory("ALL");
                loadEvents("");
              }}>Show all events</button>
            </div>
          ) : (
            <div className="pre-events-grid">
              {visibleEvents.map((event) => (
                <ExploreEventCard key={`${event.source}-${event.id}`} event={event} />
              ))}
            </div>
          )}
        </section>

        <footer className="pre-events-footer">
          <span>LocalLens · Your city, your experiences.</span>
          <Link to="/">Discover your local world <ArrowRight size={14} /></Link>
        </footer>
      </main>
    </div>
  );
}
