import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { addDoc, collection, getDocs, query, serverTimestamp, where } from "firebase/firestore";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Compass,
  MapPin,
  PlusCircle,
  Search,
  X,
  Sparkles,
  UserRound,
} from "lucide-react";

import { auth, db } from "../../firebase";
import DashboardNavbar from "./sections/Navbar/Navbar";
import Hero from "./sections/Hero/Hero";
import "./Dashboard.css";

const shortcuts = [
  {
    icon: CalendarDays,
    eyebrow: "DISCOVER",
    title: "Find your next event",
    description:
      "Explore festivals, workshops, hackathons and experiences happening around Bengaluru.",
    link: "/events",
    action: "Explore events",
  },
  {
    icon: Compass,
    eyebrow: "YOUR LOCAL GUIDE",
    title: "Let curiosity lead",
    description:
      "Get help discovering experiences and finding useful information about your city.",
    link: "/local-guide",
    action: "Meet LocalGuide",
  },
  {
    icon: PlusCircle,
    eyebrow: "COMMUNITY",
    title: "Bring an event to life",
    description:
      "Hosting an event? Share it with the LocalLens community for review.",
    link: "/host",
    action: "Host an event",
  },
];

const highlights = [
  {
    icon: MapPin,
    title: "Discover locally",
    description: "Find experiences around your city.",
  },
  {
    icon: Sparkles,
    title: "Explore smarter",
    description: "Use LocalGuide to make discovery easier.",
  },
  {
    icon: UserRound,
    title: "Build your profile",
    description: "Add your interests for a more relevant experience.",
  },
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_FORMATTER = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
});
const DATE_FORMATTER = new Intl.DateTimeFormat("en", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const TIME_FORMATTER = new Intl.DateTimeFormat("en", {
  hour: "numeric",
  minute: "2-digit",
});

const pad = (value) => String(value).padStart(2, "0");
const toDateKey = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const parseDateKey = (value) => {
  if (!value || typeof value !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
};

function getEventDateValue(event, key) {
  const candidates = [
    event?.schedule?.[key],
    event?.[key],
    key === "startDate" ? event?.date : null,
  ];
  return candidates.find((value) => value !== undefined && value !== null && value !== "") || "";
}

function normalizeEventDate(value) {
  if (!value) return "";
  if (typeof value === "string") {
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? "" : toDateKey(parsed);
  }
  if (typeof value?.toDate === "function") return toDateKey(value.toDate());
  if (value instanceof Date) return toDateKey(value);
  if (typeof value?.seconds === "number") return toDateKey(new Date(value.seconds * 1000));
  return "";
}

function getEventRange(event) {
  const start = normalizeEventDate(getEventDateValue(event, "startDate"));
  const end = normalizeEventDate(getEventDateValue(event, "endDate")) || start;
  return start ? { start, end: end >= start ? end : start } : null;
}

function formatTime(value) {
  if (!value) return "Time not specified";
  const [hours, minutes] = String(value).split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return String(value);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return TIME_FORMATTER.format(date);
}

function getStatusLabel(event) {
  const status = String(event?.status || event?.moderationStatus || "saved").replaceAll("_", " ");
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function buildCalendarDays(monthDate) {
  const firstDay = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const start = new Date(firstDay);
  start.setDate(firstDay.getDate() - firstDay.getDay());
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
}

export default function Dashboard() {
  const navigate = useNavigate();
  const today = useMemo(() => new Date(), []);
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(today));
  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState("");
  const [searchNotice, setSearchNotice] = useState("");
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState("");
  const [savingEvent, setSavingEvent] = useState(false);
  const [addEventError, setAddEventError] = useState("");

  const loadEvents = useCallback(async (currentUser) => {
    if (!currentUser) {
      setEvents([]);
      setEventsLoading(false);
      return;
    }

    setEventsLoading(true);
    setEventsError("");
    try {
      // Host.jsx stores every user's hosted/draft event in this collection.
      const eventsQuery = query(
        collection(db, "events"),
        where("createdBy", "==", currentUser.uid)
      );
      const snapshot = await getDocs(eventsQuery);
      const records = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
      setEvents(records.filter((event) => getEventRange(event)));
    } catch (error) {
      console.error("Dashboard calendar events could not be loaded:", error);
      setEventsError("We couldn't load your saved events. Please refresh and try again.");
    } finally {
      setEventsLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser || null);
      loadEvents(currentUser || null);
    });
    return unsubscribe;
  }, [loadEvents]);

  const calendarDays = useMemo(() => buildCalendarDays(visibleMonth), [visibleMonth]);

  const eventsByDate = useMemo(() => {
    const grouped = {};
    events.forEach((event) => {
      const range = getEventRange(event);
      if (!range) return;
      const start = parseDateKey(range.start);
      const end = parseDateKey(range.end);
      if (!start || !end) return;
      const cursor = new Date(start);
      let safety = 0;
      while (cursor <= end && safety < 366) {
        const key = toDateKey(cursor);
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(event);
        cursor.setDate(cursor.getDate() + 1);
        safety += 1;
      }
    });
    return grouped;
  }, [events]);

  const selectedEvents = eventsByDate[selectedDate] || [];
  const selectedDateObject = parseDateKey(selectedDate);
  const isCurrentMonth = (date) =>
    date.getMonth() === visibleMonth.getMonth() &&
    date.getFullYear() === visibleMonth.getFullYear();

  const changeMonth = (amount) => {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  };

  const goToToday = () => {
    setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(toDateKey(today));
  };

  const handleSearchForDate = () => {
    const dateLabel = selectedDateObject
      ? DATE_FORMATTER.format(selectedDateObject)
      : selectedDate;
    const prompt = `Find events happening on ${dateLabel}. Show me relevant events in Bengaluru and include their dates, locations, and registration links where available.`;
    navigate(`/local-guide?prompt=${encodeURIComponent(prompt)}`);
  };

  const handleAddEvent = async (event) => {
    event.preventDefault();
    const title = newEventTitle.trim();

    if (!title) {
      setAddEventError("Please enter an event name.");
      return;
    }
    if (!user) {
      setAddEventError("Please sign in to save an event to your calendar.");
      return;
    }

    setSavingEvent(true);
    setAddEventError("");
    try {
      const newEvent = {
        title,
        note: title,
        date: selectedDate,
        startDate: selectedDate,
        endDate: selectedDate,
        schedule: {
          startDate: selectedDate,
          endDate: selectedDate,
        },
        createdBy: user.uid,
        status: "saved",
        source: "dashboard-calendar",
        createdAt: serverTimestamp(),
      };

      const saved = await addDoc(collection(db, "events"), newEvent);
      setEvents((current) => [
        ...current,
        { ...newEvent, id: saved.id, createdAt: new Date() },
      ]);
      setNewEventTitle("");
    } catch (error) {
      console.error("Could not save calendar event:", error);
      setAddEventError("Couldn't save this event. Please check your connection and try again.");
    } finally {
      setSavingEvent(false);
    }
  };

  return (
    <div className="dashboard-layout">
      <DashboardNavbar />

      <div className="dashboard-content">
        <header className="dashboard-topbar">
          <div className="dashboard-topbar-copy">
            <span>YOUR PERSONAL SPACE</span>
            <p>Welcome to your LocalLens dashboard.</p>
          </div>
          <Link to="/host" className="dashboard-host-button">
            <PlusCircle size={18} />
            <span>Host an Event</span>
            <ArrowUpRight size={17} />
          </Link>
        </header>

        <Hero />

        <section className="dashboard-extra-section dashboard-calendar-section">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-eyebrow">YOUR EVENT PLANNER</span>
              <h2>Your calendar, your experiences.</h2>
              <p>Keep track of the events you've saved or hosted. Select any date to see what's planned.</p>
            </div>

          </div>

          {showAddEvent && (
            <form className="calendar-quick-add" onSubmit={handleAddEvent}>
              <div className="calendar-quick-add-copy">
                <span className="calendar-overline">QUICK NOTES</span>
                <strong>Write something for {selectedDateObject ? DATE_FORMATTER.format(selectedDateObject) : selectedDate}</strong>
                <span>Add as many separate notes or events as you need.</span>
              </div>
              <div className="calendar-quick-add-fields">
                <textarea
                  value={newEventTitle}
                  onChange={(event) => setNewEventTitle(event.target.value)}
                  placeholder="Write an event, reminder or note..."
                  maxLength={500}
                  rows={3}
                  autoFocus
                  aria-label="Event or note"
                />
                <button type="submit" disabled={savingEvent || !user}>
                  {savingEvent ? "Saving..." : "Add to calendar"}
                </button>
              </div>
              {addEventError && <p className="calendar-quick-add-error" role="alert">{addEventError}</p>}
              {!user && <p className="calendar-quick-add-error">Sign in to save calendar events.</p>}
            </form>
          )}

          <div className="dashboard-calendar-card">
            <div className="calendar-main-panel">
              <div className="calendar-toolbar">
                <div className="calendar-month-copy">
                  <span className="calendar-overline">YOUR SCHEDULE</span>
                  <h3>{MONTH_FORMATTER.format(visibleMonth)}</h3>
                </div>
                <div className="calendar-controls">
                  <button
                    type="button"
                    className="calendar-add-button calendar-toolbar-add-button"
                    onClick={() => {
                      setShowAddEvent((open) => !open);
                      setAddEventError("");
                    }}
                  >
                    {showAddEvent ? <X size={16} /> : <PlusCircle size={16} />}
                    {showAddEvent ? "Close" : "Add event"}
                  </button>
                  <button type="button" className="calendar-today-button" onClick={goToToday}>Today</button>
                  <button type="button" className="calendar-icon-button" aria-label="Previous month" onClick={() => changeMonth(-1)}>
                    <ChevronLeft size={19} />
                  </button>
                  <button type="button" className="calendar-icon-button" aria-label="Next month" onClick={() => changeMonth(1)}>
                    <ChevronRight size={19} />
                  </button>
                </div>
              </div>

              <div className="calendar-weekdays">
                {WEEKDAYS.map((day) => <span key={day}>{day}</span>)}
              </div>

              <div className="calendar-grid">
                {calendarDays.map((date) => {
                  const key = toDateKey(date);
                  const dayEvents = eventsByDate[key] || [];
                  const selected = key === selectedDate;
                  const isToday = key === toDateKey(today);
                  return (
                    <button
                      type="button"
                      key={key}
                      className={[
                        "calendar-day",
                        !isCurrentMonth(date) ? "outside-month" : "",
                        selected ? "selected" : "",
                        isToday ? "is-today" : "",
                        dayEvents.length ? "has-events" : "",
                      ].filter(Boolean).join(" ")}
                      onClick={() => {
                        setSelectedDate(key);
                        setSearchNotice("");
                      }}
                      aria-label={`${DATE_FORMATTER.format(date)}${dayEvents.length ? `, ${dayEvents.length} event${dayEvents.length > 1 ? "s" : ""}` : ""}`}
                      aria-pressed={selected}
                    >
                      <span className="calendar-day-number">{date.getDate()}</span>
                      {dayEvents.length > 0 && (
                        <span className="calendar-event-dots" aria-hidden="true">
                          {dayEvents.slice(0, 3).map((event, index) => (
                            <i key={`${event.id}-${index}`} />
                          ))}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="calendar-legend">
                <span><i className="legend-dot legend-dot-event" /> Events recorded</span>
                <span><i className="legend-dot legend-dot-today" /> Today</span>
              </div>
            </div>

            <aside className="calendar-details-panel">
              <div className="calendar-details-topline">
                <span className="calendar-overline">SELECTED DATE</span>
                <span className="calendar-date-badge"><CalendarDays size={14} /> {selectedEvents.length} event{selectedEvents.length === 1 ? "" : "s"}</span>
              </div>
              <h3>{selectedDateObject ? DATE_FORMATTER.format(selectedDateObject) : "Choose a date"}</h3>
              <p className="calendar-details-intro">Here's what's on your schedule for this day.</p>

              <div className="calendar-event-list">
                {eventsLoading ? (
                  <div className="calendar-empty-state"><span className="calendar-loading-dot" /> Loading your events...</div>
                ) : eventsError ? (
                  <div className="calendar-empty-state calendar-error-state">{eventsError}</div>
                ) : selectedEvents.length ? (
                  selectedEvents.map((event) => {
                    const schedule = event.schedule || {};
                    const location = event.location || {};
                    const range = getEventRange(event);
                    return (
                      <article className="calendar-event-card" key={event.id}>
                        <div className="calendar-event-card-top">
                          <span className="calendar-event-category">{event.category || event.basics?.category || "EVENT"}</span>
                          <span className="calendar-event-status">{getStatusLabel(event)}</span>
                        </div>
                        <h4>{event.title || event.basics?.title || "Untitled event"}</h4>
                        <div className="calendar-event-meta">
                          <span><Clock3 size={14} /> {formatTime(schedule.startTime)}{schedule.endTime ? ` – ${formatTime(schedule.endTime)}` : ""}</span>
                          <span><MapPin size={14} /> {location.venueName || location.city || "Location not specified"}</span>
                        </div>
                        {range && range.start !== range.end && (
                          <p className="calendar-event-range">Runs {range.start} to {range.end}</p>
                        )}
                        <Link to={`/host?edit=${encodeURIComponent(event.id)}`} className="calendar-event-edit-link">
                          View / manage event <ArrowRight size={15} />
                        </Link>
                      </article>
                    );
                  })
                ) : (
                  <div className="calendar-empty-state">
                    <div className="calendar-empty-icon"><CalendarDays size={23} /></div>
                    <strong>No events recorded</strong>
                    <span>This date is free for now. Use “Add event” above to record something here.</span>
                  </div>
                )}
              </div>

              <button type="button" className="calendar-search-button" onClick={handleSearchForDate}>
                <Search size={17} /> Search for events on this date
                <ArrowRight size={16} />
              </button>
              {searchNotice && <p className="calendar-search-notice" role="status">{searchNotice}</p>}
            </aside>
          </div>
          <p className="calendar-data-note">Your calendar is synced with events saved under your LocalLens account, including drafts and submitted events.</p>
        </section>

        <section className="dashboard-extra-section">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-eyebrow">MAKE SOMETHING HAPPEN</span>
              <h2>Where would you like to go next?</h2>
              <p>Your next experience, discovery or community contribution starts here.</p>
            </div>
          </div>
          <div className="dashboard-shortcut-grid">
            {shortcuts.map((item) => {
              const Icon = item.icon;
              return (
                <article className="dashboard-shortcut-card" key={item.title}>
                  <div className="dashboard-shortcut-icon"><Icon size={22} /></div>
                  <span className="dashboard-eyebrow">{item.eyebrow}</span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <Link to={item.link} className="dashboard-shortcut-link">{item.action}<ArrowRight size={17} /></Link>
                </article>
              );
            })}
          </div>
        </section>

        <section className="dashboard-extra-section dashboard-highlights">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-eyebrow">THE LOCAL LENS EXPERIENCE</span>
              <h2>Discover more. Experience more.</h2>
              <p>Everything you need to make the most of what's happening around you.</p>
            </div>
          </div>
          <div className="dashboard-highlight-grid">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <article className="dashboard-highlight-card" key={item.title}>
                  <div className="dashboard-highlight-icon"><Icon size={21} /></div>
                  <div><h3>{item.title}</h3><p>{item.description}</p></div>
                </article>
              );
            })}
          </div>
        </section>

        <footer className="dashboard-page-footer">
          <span>Made for curious minds.</span>
          <span>LocalLens <i>•</i> Discover more.</span>
        </footer>
      </div>
    </div>
  );
}
