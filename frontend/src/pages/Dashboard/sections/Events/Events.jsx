
import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";

import {
  CalendarDays,
  Clock3,
  MapPin,
  Ticket,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Search,
  SlidersHorizontal,
  Sparkles,
  MapPinned,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Globe,
  Users,
  Building2,
  
  ShieldCheck,
  CalendarCheck,
  Image as ImageIcon,
  ThumbsUp,
  ThumbsDown,
  UserRoundPlus,
} from "lucide-react";

import { auth, db } from "../../../../firebase";
import { API_BASE_URL } from "../../../../api.js";
import DashboardNavbar from "../Navbar/Navbar";
import "./Events.css";

const API_BASE = API_BASE_URL;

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
    venue: {
      name: event.venue?.name || event.venue?.venueName || "",
      city: event.venue?.city || event.city || "",
      state: event.venue?.state || event.state || "",
      address: event.venue?.address || event.address || "",
      country: event.venue?.country || event.country || "",
    },
    city: event.venue?.city || event.city || "",
    state: event.venue?.state || event.state || "",
    country: event.venue?.country || event.country || "",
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
      name:
        event.venue?.name ||
        event.location?.venueName ||
        event.city ||
        "Location not specified",
      city:
        event.city ||
        event.venue?.city ||
        event.location?.city ||
        "",
      state:
        event.state ||
        event.venue?.state ||
        event.location?.state ||
        "",
      address:
        event.address ||
        event.venue?.address ||
        event.location?.address ||
        "",
      country:
        event.country ||
        event.venue?.country ||
        event.location?.country ||
        "",
    },
    city:
      event.city ||
      event.venue?.city ||
      event.location?.city ||
      "",
    state:
      event.state ||
      event.venue?.state ||
      event.location?.state ||
      "",
    country:
      event.country ||
      event.venue?.country ||
      event.location?.country ||
      "",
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

/* =========================================
   NORMALIZE PLACE
========================================= */

function normalizePlace(place, fallbackName) {
  if (!place) return null;

  const lat = Number(place.lat);
  const lon = Number(place.lon);

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return null;
  }

  return {
    name: place.name || fallbackName,
    city: place.city || place.name || fallbackName,
    state: place.state || "",
    country: String(place.country || "IN").toUpperCase(),
    lat,
    lon,
  };
}

/* =========================================
   REGION MATCHING
========================================= */

function normalizeLocationText(value = "") {
  return String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getEventMode(event) {
  return normalizeLocationText(
    event.eventType || event.mode || event.format || ""
  );
}

function isOnlineEvent(event) {
  const mode = getEventMode(event);
  return mode === "online" || mode === "virtual" || mode.includes("online") || mode.includes("virtual");
}

function matchesSelectedRegion(event, selectedRegion) {
  // Online events are not tied to a physical city.
  if (isOnlineEvent(event)) return true;

  const targetCity = normalizeLocationText(selectedRegion?.city || selectedRegion?.name || "");
  const targetState = normalizeLocationText(selectedRegion?.state || "");
  if (!targetCity) return false;

  const city = normalizeLocationText(
    event.city || event.venue?.city || event.location?.city || ""
  );
  const state = normalizeLocationText(
    event.state || event.venue?.state || event.location?.state || ""
  );
  const address = normalizeLocationText(
    event.venue?.address || event.location?.address || event.address || ""
  );
  const venueText = normalizeLocationText(event.venue?.name || "");

  // Prefer an explicit city match; do not let missing locations leak through.
  if (city) return city === targetCity || city.startsWith(`${targetCity} `) || targetCity.startsWith(`${city} `);

  if (address && (address.includes(targetCity) || (targetState && address.includes(targetState)))) {
    return address.includes(targetCity);
  }

  // Some feeds put the city only in the venue name.
  if (venueText && (venueText === targetCity || venueText.includes(` ${targetCity} `))) {
    return true;
  }

  // State alone is not enough to establish that an event is in the selected city.
  return false;
}

/* =========================================
   EVENT CARD
========================================= */

function EventCard({ event }) {
  const navigate = useNavigate();
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [matchRequirement, setMatchRequirement] = useState("");
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchError, setMatchError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");

  // Keep the matchmaking dialog above card hover/transform layers and
  // prevent the page behind it from moving while the dialog is open.
  useEffect(() => {
    if (!showMatchModal) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape" && !matchLoading) {
        setShowMatchModal(false);
      }
    };
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [showMatchModal, matchLoading]);

  const isTechnicalEvent =
    event.category === "Technical" || event.source === "Brabble";

  useEffect(() => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    const eventKey = `${event.source}-${event.id}`;
    const feedbackId = `${currentUser.uid}__${encodeURIComponent(eventKey)}`;

    getDoc(doc(db, "eventFeedback", feedbackId))
      .then((snapshot) => {
        if (snapshot.exists()) {
          setFeedback(snapshot.data().interest || "");
        }
      })
      .catch((error) => {
        console.warn("Could not load saved event feedback:", error);
      });
  }, [event.id, event.source]);

  const handleFeedback = async (value) => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      setFeedbackMessage("Please sign in to save your event preferences.");
      return;
    }

    const eventKey = `${event.source}-${event.id}`;
    const feedbackId = `${currentUser.uid}__${encodeURIComponent(eventKey)}`;
    const feedbackRef = doc(db, "eventFeedback", feedbackId);

    setFeedbackLoading(true);
    setFeedbackMessage("");

    try {
      const existing = await getDoc(feedbackRef);
      const payload = {
        userId: currentUser.uid,
        eventKey,
        eventId: String(event.id),
        eventTitle: String(event.title || "Untitled event"),
        eventSource: String(event.source || "Unknown"),
        eventCategory: isTechnicalEvent ? "Technical" : "Non technical",
        interest: value,
        updatedAt: serverTimestamp(),
      };

      if (!existing.exists()) {
        payload.createdAt = serverTimestamp();
      }

      await setDoc(feedbackRef, payload, { merge: true });
      setFeedback(value);
      setFeedbackMessage(
        value === "interested"
          ? "Saved — we'll use this to improve your recommendations."
          : "Noted — we'll show you fewer events like this."
      );
    } catch (error) {
      console.error("LocalLens event feedback error:", error);
      setFeedbackMessage(
        error.code === "permission-denied"
          ? "Couldn't save your preference. Check eventFeedback Firestore rules."
          : "Couldn't save your preference. Please try again."
      );
    } finally {
      setFeedbackLoading(false);
    }
  };
  const openMatchForm = () => {
    setMatchRequirement("");
    setMatchError("");
    setShowMatchModal(true);
  };

  const handleStartMatching = async (e) => {
    e.preventDefault();
    const currentUser = auth.currentUser;

    if (!currentUser) {
      setMatchError("Please sign in before starting a search.");
      return;
    }

    const requirement = matchRequirement.trim();
    if (!requirement) {
      setMatchError("Please tell us what kind of teammate or buddy you're looking for.");
      return;
    }

    setMatchLoading(true);
    setMatchError("");

    try {
      const token = await currentUser.getIdToken();
      const searchType = isTechnicalEvent ? "teammate" : "event-buddy";
      const eventSnapshot = {
        id: String(event.id),
        source: String(event.source || "Unknown"),
        title: String(event.title || "Untitled event"),
        category: isTechnicalEvent ? "Technical" : "Non technical",
        date: getEventDate(event) || null,
        location: getEventLocation(event),
        eventUrl: event.eventUrl || "",
        image: event.featuredEventPhoto?.highResUrl || "",
      };

      const response = await fetch(`${API_BASE}/api/team-matching/search`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          eventId: String(event.id),
          eventSource: String(event.source || "Unknown"),
          eventTitle: String(event.title || "Untitled event"),
          eventCategory: isTechnicalEvent ? "Technical" : "Non technical",
          searchType,
          requirements: requirement,
          eventSnapshot,
        }),
      });

      const responseText = await response.text();
      let data = {};
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error("The server returned an invalid response.");
      }
      if (!response.ok || data.success === false) {
        throw new Error(data.message || data.error || `Search could not be started (${response.status}).`);
      }

      const searchId = data.searchId || data.search?.id || data.id || "";
      setShowMatchModal(false);
      navigate("/teammate", {
        state: {
          searchInitiated: true,
          searchId,
          event: eventSnapshot,
          requirements: requirement,
          searchType,
        },
      });
    } catch (error) {
      console.error("Team matching request failed:", error);
      setMatchError(error.message || "Unable to start your search. Please try again.");
    } finally {
      setMatchLoading(false);
    }
  };

  const image = event.featuredEventPhoto?.highResUrl || "";
  const description = cleanDescription(event.description);
  const venue = getEventLocation(event);

  const isLocal = event.source === "LocalLens";
  const isBrabble = event.source === "Brabble";

  const price = isBrabble
    ? event.feeLabel || formatMoney(event.feeSettings?.amount)
    : formatMoney(event.feeSettings?.amount);

  const localLink = `/events/local/${event.id}`;

  return (
    <article className="ll-event-card">
      <div className="ll-event-image-wrap">
        {image ? (
          <img
            src={image}
            alt={event.title}
            className="ll-event-image"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <div className="ll-event-image-placeholder">
            <CalendarDays size={34} />
            <span>{isLocal ? "LocalLens Event" : "Discover Event"}</span>
          </div>
        )}

        <span className="ll-event-type">
          {event.eventType === "online" ||
          event.eventType === "ONLINE"
            ? "Online"
            : event.eventType === "hybrid"
              ? "Hybrid"
              : "In person"}
        </span>

        <span
          className={`ll-source-badge ${
            isLocal ? "ll-source-local" : ""
          }`}
        >
          {isLocal ? (
            <>
              <Sparkles size={12} />
              Powered by LocalLens
            </>
          ) : (
            `Powered by ${event.source}`
          )}
        </span>
      </div>

      <div className="ll-event-card-content">
        <div className="ll-event-date">
          <CalendarDays size={15} />
          <span>{formatDate(getEventDate(event))}</span>
        </div>

        <h3>{event.title}</h3>

        <p className="ll-event-description">
          {description
            ? `${description.slice(0, 145)}${
                description.length > 145 ? "..." : ""
              }`
            : "Discover this event and find out more."}
        </p>

        <div className="ll-event-details">
          <div>
            <MapPin size={15} />
            <span title={venue}>{venue}</span>
          </div>

          {(event.startTime || event.dateTime) && (
            <div>
              <Clock3 size={15} />
              <span>
                {event.startTime
                  ? formatTime(event.startTime)
                  : formatTime(event.dateTime)}
              </span>
            </div>
          )}

          <div>
            <Ticket size={15} />
            <span>{price}</span>
          </div>
        </div>

        {isLocal ? (
          <Link to={localLink} className="ll-event-link">
            View event <ArrowRight size={15} />
          </Link>
        ) : (
          <a
            href={event.eventUrl || "#"}
            target="_blank"
            rel="noreferrer"
            className="ll-event-link"
          >
            View event <ExternalLink size={15} />
          </a>
        )}

        <button
          type="button"
          onClick={openMatchForm}
          className="ll-event-connect-link"
        >
          {isTechnicalEvent ? <Users size={16} /> : <UserRoundPlus size={16} />}
          {isTechnicalEvent ? "Find teammates" : "Find an event buddy"}
          <ArrowRight size={15} />
        </button>

        {showMatchModal && createPortal(
          <div className="ll-match-modal-backdrop" role="presentation" onMouseDown={(e) => {
            if (e.target === e.currentTarget && !matchLoading) setShowMatchModal(false);
          }}>
            <section className="ll-match-modal" role="dialog" aria-modal="true" aria-labelledby={`match-title-${event.id}`}>
              <button
                type="button"
                className="ll-match-modal-close"
                onClick={() => setShowMatchModal(false)}
                disabled={matchLoading}
                aria-label="Close"
              >×</button>
              <div className="ll-match-modal-icon"><Users size={22} /></div>
              <span className="ll-match-modal-eyebrow">LOCALLENS MATCHMAKING</span>
              <h2 id={`match-title-${event.id}`}>
                {isTechnicalEvent ? "Find your teammates" : "Find an event buddy"}
              </h2>
              <p className="ll-match-modal-intro">
                Tell us who you are looking for. We'll use your requirement and this event to start finding compatible people.
              </p>
              <div className="ll-match-event-summary">
                <strong>{event.title}</strong>
                <span>{event.source} · {formatDate(getEventDate(event))}</span>
              </div>
              <form onSubmit={handleStartMatching}>
                <label htmlFor={`match-requirement-${event.id}`}>What are you looking for?</label>
                <textarea
                  id={`match-requirement-${event.id}`}
                  value={matchRequirement}
                  onChange={(e) => setMatchRequirement(e.target.value)}
                  placeholder={isTechnicalEvent
                    ? "Example: Looking for a teammate skilled in React and Python. Prefer someone interested in AI/ML and available for the full hackathon."
                    : "Example: Looking for a friendly event buddy who enjoys networking and can attend the event with me."}
                  rows={4}
                  maxLength={1000}
                  required
                  disabled={matchLoading}
                />
                <div className="ll-match-character-count">{matchRequirement.length}/1000</div>
                {matchError && <p className="ll-match-error" role="alert">{matchError}</p>}
                <button type="submit" className="ll-match-submit" disabled={matchLoading || !matchRequirement.trim()}>
                  {matchLoading ? <><LoaderCircle size={17} className="ll-match-spinner" /> Starting search...</> : <>Search for {isTechnicalEvent ? "teammates" : "a buddy"} <ArrowRight size={17} /></>}
                </button>
                <p className="ll-match-privacy-note">Your search is shared only with eligible users who have opted into matchmaking.</p>
              </form>
            </section>
          </div>,
          document.body
        )}

        <div className="ll-event-feedback">
          <span className="ll-event-feedback-label">Would you like to attend this?</span>
          <div className="ll-event-feedback-buttons">
            <button
              type="button"
              className={`ll-feedback-button ${feedback === "interested" ? "is-selected" : ""}`}
              onClick={() => handleFeedback("interested")}
              disabled={feedbackLoading}
              aria-pressed={feedback === "interested"}
            >
              <ThumbsUp size={15} /> Interested
            </button>
            <button
              type="button"
              className={`ll-feedback-button ${feedback === "not_interested" ? "is-selected" : ""}`}
              onClick={() => handleFeedback("not_interested")}
              disabled={feedbackLoading}
              aria-pressed={feedback === "not_interested"}
            >
              <ThumbsDown size={15} /> Not for me
            </button>
          </div>
          {feedbackMessage && (
            <p className="ll-event-feedback-notice" role="status">
              {feedbackMessage}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

/* =========================================
   EVENTS LIST PAGE
========================================= */

export default function Events() {
  const [activeCategory, setActiveCategory] = useState("ALL");

  const [regionInput, setRegionInput] = useState("Bengaluru");
  const [region, setRegion] = useState(DEFAULT_REGION);

  const [searchInput, setSearchInput] = useState("");

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [regionLoading, setRegionLoading] = useState(false);

  const [error, setError] = useState("");
  const [regionMessage, setRegionMessage] = useState("");
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const requestSequence = useMemo(() => ({ current: 0 }), []);

  const loadEvents = useCallback(
    async (searchTerm = "", selectedRegion = DEFAULT_REGION) => {
      const requestId = ++requestSequence.current;
      setLoading(true);
      setError("");

      const results = [];
      const failures = [];

      /* Scrappa: non-technical events */
      try {
        const params = new URLSearchParams({
          query: searchTerm.trim() || "events",
          lat: String(selectedRegion.lat),
          lon: String(selectedRegion.lon),
          city: selectedRegion.city,
          state: selectedRegion.state,
          country: selectedRegion.country,
          radius: "25",
          page_size: String(EVENTS_PER_PAGE),
          event_type: "PHYSICAL",
        });

        const data = await fetchJSON(
          `${API_BASE}/api/events/scrappa/search?${params}`
        );

        const scrappaEvents = (data.events || [])
          .map(normalizeScrappaEvent)
          .filter(Boolean)
          .filter(
            (event) =>
              !event.isCancelled &&
              event.status !== "CANCELLED"
          );

        results.push(...scrappaEvents);
      } catch (err) {
        console.error("Scrappa error:", err);
        failures.push(`Scrappa: ${err.message}`);
      }

      /* Brabble: technical events */
      try {
        const params = new URLSearchParams({
          hub: "hackathons",
          limit: "100",
          offset: "0",
          city: selectedRegion.city || "",
          state: selectedRegion.state || "",
          country: selectedRegion.country || "",
          lat: String(selectedRegion.lat ?? ""),
          lon: String(selectedRegion.lon ?? ""),
        });

        const data = await fetchJSON(
          `${API_BASE}/api/events/brabble/listings?${params}`
        );

        const brabbleEvents = (data.listings || [])
          .map(normalizeBrabbleEvent)
          .filter(Boolean);

        results.push(...brabbleEvents);
      } catch (err) {
        console.error("Brabble error:", err);
        failures.push(`Brabble: ${err.message}`);
      }

      /* LocalLens: approved Firestore events */
      try {
        const publishedQuery = query(
          collection(db, "events"),
          where("status", "==", "published"),
          where("moderationStatus", "==", "approved")
        );

        const snapshot = await getDocs(publishedQuery);

        const localEvents = snapshot.docs
          .map(normalizeLocalEvent)
          .filter(Boolean);

        results.push(...localEvents);
      } catch (err) {
        console.error("LocalLens Firestore error:", err);
        failures.push(`LocalLens: ${err.message}`);
      }

      /* Deduplicate */
      const uniqueEvents = Array.from(
        new Map(
          results.map((event) => [
            `${event.source}-${event.id}`,
            event,
          ])
        ).values()
      );

      /* Apply the selected region to every physical-event provider. */
      const regionFiltered = uniqueEvents.filter((event) =>
        matchesSelectedRegion(event, selectedRegion)
      );

      /* Search across all sources */
      const term = searchTerm.trim().toLowerCase();

      const searchedEvents = term
        ? regionFiltered.filter((event) => {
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
            ]
              .join(" ")
              .toLowerCase();

            return searchable.includes(term);
          })
        : regionFiltered;

      searchedEvents.sort((a, b) => {
        const dateA = new Date(getEventDate(a) || "2999-01-01");
        const dateB = new Date(getEventDate(b) || "2999-01-01");
        return dateA - dateB;
      });

      // Ignore an older request if the user changed city/search while it was running.
      if (requestId !== requestSequence.current) return;

      setEvents(searchedEvents);
      setFeaturedIndex(0);

      if (failures.length === 3) {
        setError(failures.join(" | "));
      } else if (failures.length > 0) {
        console.warn("Some event providers failed:", failures);
      }

      setLoading(false);
    },
    [requestSequence]
  );

  useEffect(() => {
    loadEvents("", DEFAULT_REGION);
  }, [loadEvents]);

  const featuredEvents = useMemo(
    () => events.filter(
      (event) => event.featuredEventPhoto?.highResUrl
    ).slice(0, 6),
    [events]
  );

  const featuredEvent =
    featuredEvents[featuredIndex] || events[0];

  useEffect(() => {
    if (featuredEvents.length <= 1) return;

    const timer = setInterval(() => {
      setFeaturedIndex(
        (current) => (current + 1) % featuredEvents.length
      );
    }, 5500);

    return () => clearInterval(timer);
  }, [featuredEvents.length]);

  const visibleEvents = useMemo(() => {
    if (activeCategory === "ALL") return events;

    return events.filter(
      (event) => event.category === activeCategory
    );
  }, [events, activeCategory]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadEvents(searchInput, region);
  };

  const handleRegionChange = async (e) => {
    e.preventDefault();

    const requestedRegion = regionInput.trim();

    if (!requestedRegion) {
      setRegionMessage("Please enter a city or region.");
      return;
    }

    setRegionLoading(true);
    setRegionMessage("");
    setError("");

    try {
      const data = await fetchJSON(
        `${API_BASE}/api/events/scrappa/places?q=${encodeURIComponent(
          requestedRegion
        )}`
      );

      const nextRegion = normalizePlace(
        data.results?.[0],
        requestedRegion
      );

      if (!nextRegion) {
        setRegionMessage(
          "We couldn't find that region. Try another city."
        );
        return;
      }

      setRegion(nextRegion);
      setRegionInput(nextRegion.name);

      setRegionMessage(
        `Showing events near ${nextRegion.name}`
      );

      await loadEvents(searchInput, nextRegion);
    } catch (err) {
      setRegionMessage(err.message || "Unable to find that region.");
    } finally {
      setRegionLoading(false);
    }
  };

  const changeFeatured = (direction) => {
    if (!featuredEvents.length) return;

    setFeaturedIndex(
      (current) =>
        (current + direction + featuredEvents.length) %
        featuredEvents.length
    );
  };

  return (
    <div className="ll-events-layout">
      <DashboardNavbar />

      <main className="ll-events-page">
        <div className="ll-events-container">
          <section className="ll-events-heading">
            <div>
              <div className="ll-eyebrow">
                <Sparkles size={15} />
                DISCOVER YOUR CITY
              </div>

              <h1>
                Find your next <span>experience.</span>
              </h1>

              <p>
                From hackathons and workshops to music, culture and
                community experiences — discover what's happening
                around you.
              </p>
            </div>

            <div className="ll-events-heading-decoration">
              <MapPinned size={42} strokeWidth={1.3} />
            </div>
          </section>

          {/* FEATURED EVENT */}
          {featuredEvent && (
            <section className="ll-featured-section">
              <div
                className="ll-featured-banner"
                key={`${featuredEvent.source}-${featuredEvent.id}`}
              >
                {featuredEvent.featuredEventPhoto?.highResUrl && (
                  <img
                    className="ll-featured-background"
                    src={featuredEvent.featuredEventPhoto.highResUrl}
                    alt=""
                  />
                )}

                <div className="ll-featured-overlay" />

                <div className="ll-featured-content">
                  <span className="ll-featured-label">
                    <Sparkles size={14} />
                    HAPPENING AROUND YOU
                  </span>

                  <h2>{featuredEvent.title}</h2>

                  <div className="ll-featured-meta">
                    <span>
                      <CalendarDays size={15} />
                      {formatDate(getEventDate(featuredEvent))}
                    </span>

                    <span>
                      <MapPin size={15} />
                      {getEventLocation(featuredEvent)}
                    </span>
                  </div>

                  {featuredEvent.source === "LocalLens" ? (
                    <Link
                      to={`/events/local/${featuredEvent.id}`}
                      className="ll-featured-button"
                    >
                      View event <ArrowRight size={15} />
                    </Link>
                  ) : (
                    <a
                      href={featuredEvent.eventUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="ll-featured-button"
                    >
                      Explore event <ExternalLink size={15} />
                    </a>
                  )}
                </div>

                {featuredEvents.length > 1 && (
                  <div className="ll-featured-controls">
                    <button
                      type="button"
                      onClick={() => changeFeatured(-1)}
                      aria-label="Previous featured event"
                    >
                      <ChevronLeft size={20} />
                    </button>

                    <span>
                      {featuredIndex + 1} / {featuredEvents.length}
                    </span>

                    <button
                      type="button"
                      onClick={() => changeFeatured(1)}
                      aria-label="Next featured event"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* SEARCH */}
          <section className="ll-event-search-panel">
            <form className="ll-event-search" onSubmit={handleSearch}>
              <Search size={19} />

              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search events, hackathons, music, workshops..."
                aria-label="Search events"
              />

              <button type="submit" disabled={loading}>
                {loading ? (
                  <LoaderCircle className="ll-spin" size={17} />
                ) : (
                  <Search size={17} />
                )}
                Search
              </button>
            </form>

            <form className="ll-region-search" onSubmit={handleRegionChange}>
              <div className="ll-region-input">
                <MapPin size={18} />

                <input
                  type="text"
                  value={regionInput}
                  onChange={(e) => setRegionInput(e.target.value)}
                  placeholder="Enter city or region"
                  aria-label="Choose region"
                />
              </div>

              <button type="submit" disabled={regionLoading}>
                {regionLoading ? (
                  <LoaderCircle className="ll-spin" size={17} />
                ) : (
                  <MapPinned size={17} />
                )}
                Change region
              </button>
            </form>

            {regionMessage && (
              <p className="ll-region-message">{regionMessage}</p>
            )}
          </section>

          {/* CATEGORIES */}
          <section className="ll-event-category-section">
            <div className="ll-category-heading">
              <div>
                <h2>Explore events</h2>
                <p>Find something interesting to do next.</p>
              </div>

              <span className="ll-current-region">
                <MapPin size={14} />
                {region.city}
              </span>
            </div>

            <div className="ll-event-tabs" role="tablist">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === category}
                  className={
                    activeCategory === category ? "active" : ""
                  }
                  onClick={() => setActiveCategory(category)}
                >
                  {category === "ALL" && (
                    <SlidersHorizontal size={16} />
                  )}
                  {category}
                </button>
              ))}
            </div>
          </section>

          {/* RESULTS */}
          <div className="ll-events-results-heading">
            <div>
              <h2>
                {activeCategory === "ALL"
                  ? "Events around you"
                  : `${activeCategory} events`}
              </h2>

              <p>
                {loading
                  ? "Finding events..."
                  : `${visibleEvents.length} events found`}
              </p>
            </div>

            <span className="ll-powered-by">
              Brabble · Scrappa · LocalLens
            </span>
          </div>

          {loading ? (
            <div className="ll-events-loading">
              <LoaderCircle className="ll-spin" size={34} />
              <p>
                Finding experiences around {region.city}...
              </p>
            </div>
          ) : error ? (
            <div className="ll-events-state ll-events-error">
              <AlertCircle size={30} />
              <h3>Couldn't load events</h3>
              <p>{error}</p>

              <button onClick={() => loadEvents(searchInput, region)}>
                Try again
              </button>
            </div>
          ) : visibleEvents.length === 0 ? (
            <div className="ll-events-state">
              <CalendarDays size={34} />
              <h3>No events found</h3>
              <p>
                Try another keyword or choose a different category
                to discover more experiences.
              </p>

              <button
                onClick={() => {
                  setSearchInput("");
                  setActiveCategory("ALL");
                  loadEvents("", region);
                }}
              >
                Explore all events
              </button>
            </div>
          ) : (
            <div className="ll-events-grid">
              {visibleEvents.map((event) => (
                <EventCard
                  key={`${event.source}-${event.id}`}
                  event={event}
                />
              ))}
            </div>
          )}

          <footer className="ll-events-footer">
            <span>Discover more. Experience more.</span>
            <span>LocalLens · Your city, your experiences.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

/* =========================================
   LOCALLENS INTERNAL EVENT DETAILS PAGE
   Route: /events/local/:eventId
========================================= */

export function LocalEventDetails() {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [registrationValues, setRegistrationValues] = useState({});
  const [registrationSubmitting, setRegistrationSubmitting] = useState(false);
  const [registrationMessage, setRegistrationMessage] = useState("");
  const [registrationError, setRegistrationError] = useState("");

  useEffect(() => {
    let active = true;

    const loadEvent = async () => {
      setLoading(true);
      setError("");

      try {
        const reference = doc(db, "events", eventId);
        const snapshot = await getDoc(reference);

        if (!snapshot.exists()) {
          throw new Error("This event could not be found.");
        }

        const data = snapshot.data();

        if (
          data.status !== "published" &&
          data.moderationStatus !== "approved"
        ) {
          throw new Error(
            "This event is not currently available for public viewing."
          );
        }

        if (active) {
          setEvent({
            id: snapshot.id,
            ...data,
          });
          setRegistrationValues({});
          setRegistrationMessage("");
          setRegistrationError("");
        }
      } catch (err) {
        console.error("LocalLens event details error:", err);

        if (active) {
          setError(
            err.message || "Unable to load this event."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadEvent();

    return () => {
      active = false;
    };
  }, [eventId]);

  const registrationConfig = event?.registration || {};
  const attendeeFieldDefinitions = {
    fullName: { label: "Full name", type: "text", required: true },
    email: { label: "Email address", type: "email", required: true },
    phone: { label: "Phone number", type: "tel" },
    college: { label: "College / institution", type: "text" },
    designation: { label: "Role / designation", type: "text" },
    age: { label: "Age range", type: "text" },
    city: { label: "City", type: "text" },
    github: { label: "GitHub profile", type: "url" },
    linkedin: { label: "LinkedIn profile", type: "url" },
    dietary: { label: "Dietary requirements", type: "text" },
    accessibility: { label: "Accessibility requirements", type: "text" },
  };

  const selectedAttendeeFields = Array.isArray(registrationConfig.attendeeFields)
    ? registrationConfig.attendeeFields
    : ["fullName", "email"];

  const customQuestions = Array.isArray(registrationConfig.customQuestions)
    ? registrationConfig.customQuestions.filter(question => String(question || "").trim())
    : [];

  const updateRegistrationValue = (key, value) => {
    setRegistrationValues(current => ({
      ...current,
      [key]: value,
    }));
  };

  const handlePlatformRegistration = async (e) => {
    e.preventDefault();
    setRegistrationError("");
    setRegistrationMessage("");

    const currentUser = auth.currentUser;

    if (!currentUser) {
      setRegistrationError("Please sign in to LocalLens before registering.");
      return;
    }

    if (registrationConfig.registrationRequired === "no") return;

    const requestedFields = [...new Set([
      "fullName",
      "email",
      ...selectedAttendeeFields,
    ])];

    for (const fieldKey of requestedFields) {
      const definition = attendeeFieldDefinitions[fieldKey];
      if (!definition) continue;

      const value = String(registrationValues[fieldKey] || "").trim();

      if (definition.required && !value) {
        setRegistrationError(`${definition.label} is required.`);
        return;
      }

      if (
        definition.type === "email" &&
        value &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
      ) {
        setRegistrationError("Please enter a valid email address.");
        return;
      }

      if (
        definition.type === "url" &&
        value
      ) {
        try {
          const parsed = new URL(value);
          if (!["http:", "https:"].includes(parsed.protocol)) {
            throw new Error("Invalid URL");
          }
        } catch {
          setRegistrationError(`Please enter a valid ${definition.label.toLowerCase()}.`);
          return;
        }
      }
    }

    for (let index = 0; index < customQuestions.length; index += 1) {
      if (!String(registrationValues[`custom_${index}`] || "").trim()) {
        setRegistrationError(`Please answer: ${customQuestions[index]}`);
        return;
      }
    }

    setRegistrationSubmitting(true);

    try {
      const answers = {};

      requestedFields.forEach(fieldKey => {
        if (registrationValues[fieldKey] !== undefined) {
          answers[fieldKey] = String(registrationValues[fieldKey]).trim();
        }
      });

      const additionalAnswers = customQuestions.map((question, index) => ({
        question,
        answer: String(registrationValues[`custom_${index}`] || "").trim(),
      }));

      await addDoc(collection(db, "eventRegistrations"), {
        eventId: event.id,
        eventTitle: event.basics?.title || event.title || "LocalLens event",
        eventOwnerUid: event.createdBy || "",
        attendeeUid: currentUser.uid,
        attendeeEmail: currentUser.email || answers.email || "",
        attendeeName: answers.fullName || currentUser.displayName || "",
        answers,
        additionalAnswers,
        registrationStatus:
          registrationConfig.pricing === "paid"
            ? "pending_payment"
            : registrationConfig.approval === "manual"
              ? "pending"
              : "confirmed",
        paymentStatus:
          registrationConfig.pricing === "paid" ? "unpaid" : "not_required",
        source: "LocalLens",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setRegistrationMessage(
        registrationConfig.pricing === "paid"
          ? "Your registration details have been submitted. Your place is not confirmed until the organiser verifies your payment."
          : registrationConfig.approval === "manual"
            ? "Your registration has been submitted. The organiser will review it."
            : "You're registered! Your place has been confirmed."
      );
      setRegistrationValues({});
    } catch (err) {
      console.error("LocalLens registration error:", err);
      setRegistrationError(
        err.code === "permission-denied"
          ? "Registration could not be saved. Please check that eventRegistrations create permissions are configured in Firestore rules."
          : err.message || "Unable to submit your registration. Please try again."
      );
    } finally {
      setRegistrationSubmitting(false);
    }
  };

  const goBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/events");
    }
  };

  if (loading) {
    return (
      <div className="ll-events-layout">
        <DashboardNavbar />
        <main className="ll-event-detail-page">
          <div className="ll-detail-state">
            <LoaderCircle className="ll-spin" size={35} />
            <p>Loading event details...</p>
          </div>
        </main>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="ll-events-layout">
        <DashboardNavbar />

        <main className="ll-event-detail-page">
          <button className="ll-detail-back" onClick={goBack}>
            <ArrowLeft size={17} />
            Back to events
          </button>

          <div className="ll-detail-state">
            <AlertCircle size={35} />
            <h2>Event unavailable</h2>
            <p>{error || "This event is unavailable."}</p>

            <button onClick={() => navigate("/events")}>
              Explore other events
            </button>
          </div>
        </main>
      </div>
    );
  }

  const basics = event.basics || {};
  const schedule = event.schedule || {};
  const location = event.location || {};
  const organiser = event.organiser || {};
  const registration = event.registration || {};
  const media = event.media || {};
  const policies = event.policies || {};

  const gallery = String(media.galleryUrls || "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean);

  const coverImage = media.coverImageUrl || media.posterUrl || "";

  const format =
    basics.format === "online"
      ? "Online"
      : basics.format === "hybrid"
        ? "Hybrid"
        : "In person";

  const registrationPrice =
    registration.registrationRequired === "no"
      ? "Open entry"
      : registration.pricing === "paid"
        ? formatMoney(registration.ticketPrice)
        : "Free";

  return (
    <div className="ll-events-layout">
      <DashboardNavbar />

      <main className="ll-event-detail-page">
        <div className="ll-detail-container">
          <button className="ll-detail-back" onClick={goBack}>
            <ArrowLeft size={17} />
            Back to events
          </button>

          {/* HERO */}
          <section className="ll-detail-hero">
            {coverImage ? (
              <img src={coverImage} alt={basics.title || event.title} />
            ) : (
              <div className="ll-detail-hero-placeholder">
                <CalendarDays size={55} />
                <span>LocalLens Event</span>
              </div>
            )}

            <div className="ll-detail-hero-overlay" />

            <div className="ll-detail-hero-content">
              <span className="ll-detail-source">
                <Sparkles size={13} />
                Powered by LocalLens
              </span>

              <span className="ll-detail-category">
                {basics.category || event.category || "Community event"}
              </span>

              <h1>{basics.title || event.title}</h1>

              {basics.tagline && <p>{basics.tagline}</p>}
            </div>
          </section>

          {/* MAIN CONTENT */}
          <div className="ll-detail-layout">
            <div className="ll-detail-main">
              <section className="ll-detail-section">
                <span className="ll-detail-eyebrow">ABOUT THIS EVENT</span>
                <h2>What it's all about</h2>

                <p className="ll-detail-description">
                  {basics.description || event.description || "No description provided."}
                </p>

                {basics.tags && (
                  <div className="ll-detail-tags">
                    {String(basics.tags)
                      .split(",")
                      .map((tag) => tag.trim())
                      .filter(Boolean)
                      .map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                  </div>
                )}
              </section>

              <section className="ll-detail-section">
                <span className="ll-detail-eyebrow">EVENT INFORMATION</span>
                <h2>Event details</h2>

                <div className="ll-detail-info-grid">
                  <div className="ll-detail-info-item">
                    <CalendarDays size={19} />
                    <div>
                      <small>Start date</small>
                      <strong>{formatDate(schedule.startDate)}</strong>
                    </div>
                  </div>

                  <div className="ll-detail-info-item">
                    <CalendarCheck size={19} />
                    <div>
                      <small>End date</small>
                      <strong>{formatDate(schedule.endDate)}</strong>
                    </div>
                  </div>

                  <div className="ll-detail-info-item">
                    <Clock3 size={19} />
                    <div>
                      <small>Event timing</small>
                      <strong>
                        {schedule.startTime
                          ? formatTime(schedule.startTime)
                          : "To be announced"}
                        {schedule.endTime
                          ? ` – ${formatTime(schedule.endTime)}`
                          : ""}
                      </strong>
                    </div>
                  </div>

                  <div className="ll-detail-info-item">
                    <Globe size={19} />
                    <div>
                      <small>Format</small>
                      <strong>{format}</strong>
                    </div>
                  </div>

                  <div className="ll-detail-info-item">
                    <Users size={19} />
                    <div>
                      <small>Target audience</small>
                      <strong>{basics.audience || "Everyone"}</strong>
                    </div>
                  </div>

                  <div className="ll-detail-info-item">
                    <Ticket size={19} />
                    <div>
                      <small>Entry</small>
                      <strong>{registrationPrice}</strong>
                    </div>
                  </div>
                </div>
              </section>

              {(location.venueName ||
                location.address ||
                location.onlinePlatform) && (
                <section className="ll-detail-section">
                  <span className="ll-detail-eyebrow">WHERE IT HAPPENS</span>
                  <h2>Location & venue</h2>

                  {location.venueName && (
                    <h3>{location.venueName}</h3>
                  )}

                  <p className="ll-detail-description">
                    {[
                      location.address,
                      location.area,
                      location.city,
                      location.state,
                      location.pincode,
                      location.country,
                    ]
                      .filter(Boolean)
                      .join(", ") || "Location details to be announced"}
                  </p>

                  {location.onlinePlatform && (
                    <p>
                      Online platform: <strong>{location.onlinePlatform}</strong>
                    </p>
                  )}

                  {location.joiningInstructions && (
                    <p>{location.joiningInstructions}</p>
                  )}

                  {location.mapsUrl && (
                    <a
                      href={location.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="ll-detail-text-link"
                    >
                      Open location in Google Maps
                      <ExternalLink size={14} />
                    </a>
                  )}

                  {location.parking && (
                    <p>Parking: {location.parking}</p>
                  )}

                  {location.accessibility && (
                    <p>Accessibility: {location.accessibility}</p>
                  )}
                </section>
              )}

              <section className="ll-detail-section">
                <span className="ll-detail-eyebrow">YOUR ORGANISER</span>
                <h2>Organised by</h2>

                <div className="ll-detail-organiser">
                  <div className="ll-detail-organiser-icon">
                    <Building2 size={25} />
                  </div>

                  <div>
                    <h3>{organiser.organisationName || organiser.name || "Event organiser"}</h3>

                    {organiser.designation && (
                      <p>{organiser.designation}</p>
                    )}

                    {organiser.organisationDescription && (
                      <p>{organiser.organisationDescription}</p>
                    )}
                  </div>
                </div>

                <div className="ll-detail-socials">
                  {organiser.website && (
                    <a href={organiser.website} target="_blank" rel="noreferrer">
                      <Globe size={16} /> Website
                    </a>
                  )}

                  {organiser.instagram && (
                    <a href={organiser.instagram} target="_blank" rel="noreferrer">
                     <span className="social-icon">◎</span>Instagram
                    </a>
                  )}

                  {organiser.linkedin && (
                    <a href={organiser.linkedin} target="_blank" rel="noreferrer">
                      <span className="social-icon social-linkedin">in</span> LinkedIn
                    </a>
                  )}
                </div>
              </section>

              {gallery.length > 0 && (
                <section className="ll-detail-section">
                  <span className="ll-detail-eyebrow">GALLERY</span>
                  <h2>Event moments</h2>

                  <div className="ll-detail-gallery">
                    {gallery.map((url, index) => (
                      <img
                        key={`${url}-${index}`}
                        src={url}
                        alt={`${basics.title || event.title} gallery ${index + 1}`}
                        loading="lazy"
                      />
                    ))}
                  </div>
                </section>
              )}

              {(policies.cancellationPolicy ||
                policies.codeOfConduct ||
                policies.accessibilityNotes) && (
                <section className="ll-detail-section">
                  <span className="ll-detail-eyebrow">GOOD TO KNOW</span>
                  <h2>Policies & information</h2>

                  {policies.cancellationPolicy && (
                    <div className="ll-detail-policy">
                      <h3>Cancellation policy</h3>
                      <p>{policies.cancellationPolicy}</p>
                    </div>
                  )}

                  {policies.codeOfConduct && (
                    <div className="ll-detail-policy">
                      <h3>Code of conduct</h3>
                      <p>{policies.codeOfConduct}</p>
                    </div>
                  )}

                  {policies.accessibilityNotes && (
                    <div className="ll-detail-policy">
                      <h3>Accessibility</h3>
                      <p>{policies.accessibilityNotes}</p>
                    </div>
                  )}

                  {policies.ageRestriction && (
                    <p>Age restriction: {policies.ageRestriction}</p>
                  )}
                </section>
              )}
            </div>

            {/* REGISTRATION SIDEBAR */}
            <aside className="ll-detail-sidebar">
              <div className="ll-detail-register-card">
                <span className="ll-detail-eyebrow">PARTICIPATION</span>
                <h2>Join this event</h2>

                <div className="ll-detail-price">
                  {registrationPrice}
                </div>

                {registration.capacity && (
                  <p>
                    <Users size={15} />
                    Capacity: {registration.capacity}
                  </p>
                )}

                {registration.ticketName && registration.pricing === "paid" && (
                  <p>
                    Ticket: {registration.ticketName}
                  </p>
                )}

                {registration.registrationRequired === "no" ? (
                  <div className="ll-detail-open-entry">
                    Open entry — no registration required.
                  </div>
                ) : registration.registrationMode === "external" ? (
                  <>
                    {registration.registrationInstructions && (
                      <p>{registration.registrationInstructions}</p>
                    )}

                    {registration.externalRegistrationUrl ? (
                      <a
                        href={registration.externalRegistrationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ll-detail-register-button"
                      >
                        Register on {registration.externalPlatformName || "external website"}
                        <ExternalLink size={16} />
                      </a>
                    ) : (
                      <div className="ll-detail-registration-note">
                        External registration details have not been provided yet.
                      </div>
                    )}
                  </>
                ) : (
                  <form
                    className="ll-platform-registration-form"
                    onSubmit={handlePlatformRegistration}
                  >
                    <div className="ll-platform-form-heading">
                      <strong>Register on LocalLens</strong>
                      <span>Complete the form below to reserve your place.</span>
                    </div>

                    {selectedAttendeeFields.map(fieldKey => {
                      const field = attendeeFieldDefinitions[fieldKey];
                      if (!field) return null;

                      return (
                        <label className="ll-platform-form-field" key={fieldKey}>
                          <span>
                            {field.label}
                            {field.required ? " *" : ""}
                          </span>
                          <input
                            type={field.type}
                            value={registrationValues[fieldKey] || ""}
                            onChange={e => updateRegistrationValue(fieldKey, e.target.value)}
                            required={Boolean(field.required)}
                            placeholder={`Enter ${field.label.toLowerCase()}`}
                            autoComplete={
                              fieldKey === "fullName" ? "name" :
                              fieldKey === "email" ? "email" :
                              fieldKey === "phone" ? "tel" : "off"
                            }
                          />
                        </label>
                      );
                    })}

                    {customQuestions.map((question, index) => (
                      <label className="ll-platform-form-field" key={`custom-${index}`}>
                        <span>{question} *</span>
                        <textarea
                          rows={3}
                          value={registrationValues[`custom_${index}`] || ""}
                          onChange={e => updateRegistrationValue(`custom_${index}`, e.target.value)}
                          required
                          placeholder="Your answer"
                        />
                      </label>
                    ))}

                    {registration.registrationInstructions && (
                      <p className="ll-detail-registration-note">
                        {registration.registrationInstructions}
                      </p>
                    )}

                    {registration.pricing === "paid" && (
                      <p className="ll-detail-registration-note">
                        This is a paid event. Payment is not collected by this form; follow the organiser's payment instructions.
                      </p>
                    )}

                    {registrationError && (
                      <p className="ll-registration-error" role="alert">
                        {registrationError}
                      </p>
                    )}

                    {registrationMessage && (
                      <p className="ll-registration-success" role="status">
                        {registrationMessage}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="ll-detail-register-button ll-platform-submit"
                      disabled={registrationSubmitting}
                    >
                      {registrationSubmitting ? (
                        <>
                          <LoaderCircle className="ll-spin" size={16} />
                          Submitting...
                        </>
                      ) : (
                        <>
                          Submit registration
                          <ArrowRight size={16} />
                        </>
                      )}
                    </button>

                    <small className="ll-platform-privacy-note">
                      Your details will be shared with the event organiser for event coordination.
                    </small>
                  </form>
                )}

                {media.eventWebsite && (
                  <a
                    href={media.eventWebsite}
                    target="_blank"
                    rel="noreferrer"
                    className="ll-detail-text-link"
                  >
                    Event website <ExternalLink size={14} />
                  </a>
                )}

                {media.promotionalVideoUrl && (
                  <a
                    href={media.promotionalVideoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="ll-detail-text-link"
                  >
                    Watch event video <ExternalLink size={14} />
                  </a>
                )}

                {media.brochureUrl && (
                  <a
                    href={media.brochureUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="ll-detail-text-link"
                  >
                    View brochure <ExternalLink size={14} />
                  </a>
                )}
              </div>

              <div className="ll-detail-trust-card">
                <ShieldCheck size={20} />
                <div>
                  <strong>Reviewed by LocalLens</strong>
                  <p>This event has been approved for public discovery.</p>
                </div>
              </div>
            </aside>
          </div>

          <button className="ll-detail-bottom-back" onClick={goBack}>
            <ArrowLeft size={17} />
            Back to all events
          </button>

          <footer className="ll-events-footer">
            <span>Discover more. Experience more.</span>
            <span>LocalLens · Your city, your experiences.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
