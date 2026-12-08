import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection, onSnapshot, query, where, doc, getDoc, getDocs
} from "firebase/firestore";
import {
  Search, SlidersHorizontal, CalendarDays, MapPin, Eye, Pencil,
  Plus, RefreshCw, X, Clock3, Ticket, Building2, ExternalLink,
  AlertCircle, LoaderCircle, Sparkles, Hash, ShieldCheck,
  Users, Download, ChevronDown, Mail, Phone, GraduationCap
} from "lucide-react";

import { auth, db } from "../../../../firebase";
import DashboardNavbar from "../Navbar/Navbar";
import "./HostedEvents.css";

const CATEGORY_OPTIONS = ["All categories", "Technical", "Non technical"];

function dateLabel(value) {
  if (!value) return "Date to be announced";
  const date = typeof value?.toDate === "function" ? value.toDate() : new Date(value);
  if (Number.isNaN(date.getTime())) return "Date to be announced";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function timeLabel(value) {
  if (!value) return "";
  if (/^\d{2}:\d{2}$/.test(String(value))) {
    const [h, m] = value.split(":").map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

function statusInfo(event) {
  const moderation = String(event.moderationStatus || "").toLowerCase();
  const status = String(event.status || "").toLowerCase();
  if (moderation === "approved" || (status === "published" && !moderation)) return { label: "Approved", className: "he-status-approved" };
  if (moderation === "rejected" || status === "rejected") return { label: "Rejected", className: "he-status-rejected" };
  if (moderation === "pending" || status === "pending_review") return { label: "In review", className: "he-status-review" };
  return { label: "Draft", className: "he-status-draft" };
}

function eventCategory(event) {
  const text = [
    event.category, event.basics?.category, event.basics?.subcategory,
    event.basics?.eventType, event.basics?.title
  ].join(" ").toLowerCase();
  return /technology|technical|tech|hackathon|coding|programming|developer|software|artificial intelligence|\bai\b|machine learning|robotics|cyber|data science/.test(text)
    ? "Technical" : "Non technical";
}


const ATTENDEE_FIELD_LABELS = {
  fullName: "Full name",
  email: "Email address",
  phone: "Phone number",
  college: "College / institution",
  designation: "Role / designation",
  age: "Age",
  city: "City",
  linkedin: "LinkedIn",
  github: "GitHub",
};

function displayValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function csvCell(value) {
  const text = displayValue(value).replace(/\\r?\\n/g, " ");
  return `"${text.replace(/"/g, '""')}"`;
}

function downloadAttendeesCsv(event, attendees) {
  const title = event.basics?.title || event.title || "event";
  const rows = attendees.map((attendee) => {
    const answers = attendee.answers || {};
    const additional = attendee.additionalAnswers || {};
    return {
      "Attendee name": attendee.attendeeName || answers.fullName || "",
      "Attendee email": attendee.attendeeEmail || answers.email || "",
      "Registration status": attendee.registrationStatus || "",
      "Payment status": attendee.paymentStatus || "",
      ...answers,
      ...additional,
      "Registration ID": attendee.id,
      "Registered at": attendee.createdAt?.toDate
        ? attendee.createdAt.toDate().toLocaleString("en-IN")
        : "",
    };
  });

  const headers = [...new Set(rows.flatMap(row => Object.keys(row)))];
  const csv = [
    headers.map(csvCell).join(","),
    ...rows.map(row => headers.map(header => csvCell(row[header])).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${title.replace(/[^a-z0-9-_]+/gi, "_")}_attendees.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function AttendeeDetails({ attendee }) {
  const answers = attendee.answers || {};
  const additional = attendee.additionalAnswers || {};
  const entries = Object.entries({ ...answers, ...additional });

  return (
    <div className="he-attendee-details">
      <div className="he-attendee-detail-grid">
        {entries.length ? entries.map(([key, value]) => (
          <div className="he-attendee-detail" key={key}>
            <span>{ATTENDEE_FIELD_LABELS[key] || key.replace(/([A-Z])/g, " $1").replace(/^./, c => c.toUpperCase())}</span>
            <strong>{displayValue(value)}</strong>
          </div>
        )) : <p>No additional attendee answers were saved.</p>}
      </div>
      <div className="he-attendee-meta">
        <span>Registration: <b>{attendee.registrationStatus || "—"}</b></span>
        <span>Payment: <b>{attendee.paymentStatus || "—"}</b></span>
        <span>ID: <code>{attendee.id}</code></span>
      </div>
    </div>
  );
}

function AttendeesModal({ event, attendees, loading, error, onClose, onRefresh }) {
  const [expandedId, setExpandedId] = useState(null);
  const title = event.basics?.title || event.title || "Event";

  return (
    <div className="he-modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="he-attendees-modal" role="dialog" aria-modal="true" aria-label={`Attendees for ${title}`} onMouseDown={e => e.stopPropagation()}>
        <header className="he-attendees-header">
          <div>
            <span className="he-preview-kicker"><Users size={14}/> EVENT REGISTRATIONS</span>
            <h2>Attendees list</h2>
            <p>{title}</p>
          </div>
          <button className="he-icon-button" onClick={onClose} aria-label="Close attendees"><X size={19}/></button>
        </header>

        <div className="he-attendees-toolbar">
          <div className="he-attendee-count"><strong>{loading ? "…" : attendees.length}</strong><span>registered {attendees.length === 1 ? "attendee" : "attendees"}</span></div>
          <div className="he-attendee-toolbar-actions">
            <button className="he-attendee-secondary" onClick={onRefresh} disabled={loading}><RefreshCw size={15}/> Refresh</button>
            <button className="he-attendee-export" onClick={() => downloadAttendeesCsv(event, attendees)} disabled={loading || attendees.length === 0}><Download size={16}/> Export for Excel</button>
          </div>
        </div>

        {error && <div className="he-error"><AlertCircle size={16}/>{error}</div>}
        <div className="he-attendees-content">
          {loading ? (
            <div className="he-state"><LoaderCircle className="he-spin" size={28}/><p>Fetching registrations from Firestore...</p></div>
          ) : attendees.length === 0 ? (
            <div className="he-empty"><Users size={36}/><h3>No registrations yet</h3><p>When people register for this event, their details will appear here.</p></div>
          ) : (
            <div className="he-attendee-list">
              {attendees.map((attendee, index) => {
                const answers = attendee.answers || {};
                const name = attendee.attendeeName || answers.fullName || `Attendee ${index + 1}`;
                const email = attendee.attendeeEmail || answers.email || "";
                const expanded = expandedId === attendee.id;
                return (
                  <article className={`he-attendee-card ${expanded ? "is-expanded" : ""}`} key={attendee.id}>
                    <button className="he-attendee-summary" onClick={() => setExpandedId(expanded ? null : attendee.id)} aria-expanded={expanded}>
                      <span className="he-attendee-avatar">{String(name).trim().charAt(0).toUpperCase() || "A"}</span>
                      <span className="he-attendee-primary">
                        <strong>{name}</strong>
                        <small>{email || "No email supplied"}</small>
                      </span>
                      <span className={`he-attendee-status status-${String(attendee.registrationStatus || "pending").replace(/[^a-z_]/g, "")}`}>{attendee.registrationStatus || "pending"}</span>
                      <ChevronDown className={expanded ? "is-rotated" : ""} size={18}/>
                    </button>
                    {expanded && <AttendeeDetails attendee={attendee}/>}
                  </article>
                );
              })}
            </div>
          )}
        </div>
        <footer className="he-attendees-footer">
          <span>Attendee information is visible only to the event organiser.</span>
          <button onClick={onClose}>Close</button>
        </footer>
      </section>
    </div>
  );
}

function HostedEventPreview({ event, onClose, onEdit }) {
  const basics = event.basics || {};
  const schedule = event.schedule || {};
  const location = event.location || {};
  const organiser = event.organiser || {};
  const registration = event.registration || {};
  const media = event.media || {};
  const policies = event.policies || {};
  const cover = media.coverImageUrl || media.posterUrl || "";
  const gallery = String(media.galleryUrls || "").split(",").map(v => v.trim()).filter(Boolean);
  const price = registration.registrationRequired === "no"
    ? "Open entry"
    : registration.pricing === "paid" ? `₹${registration.ticketPrice || 0}` : "Free";
  const status = statusInfo(event);

  return (
    <div className="he-modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="he-preview-modal" role="dialog" aria-modal="true" aria-label="Event preview" onMouseDown={e => e.stopPropagation()}>
        <div className="he-preview-toolbar">
          <div><span className="he-preview-kicker">PUBLIC EVENT PREVIEW</span><strong>How attendees see your event</strong></div>
          <div className="he-preview-toolbar-actions">
            <span className={`he-status ${status.className}`}>{status.label}</span>
            <button className="he-icon-button" onClick={onClose} aria-label="Close preview"><X size={19}/></button>
          </div>
        </div>
        <div className="he-public-preview">
          <div className="he-preview-hero">
            {cover ? <img src={cover} alt={basics.title || "Event cover"} /> : <div className="he-preview-no-image"><CalendarDays size={42}/><span>LocalLens Event</span></div>}
            <div className="he-preview-hero-shade"/>
            <div className="he-preview-hero-copy">
              <span className="he-preview-brand"><Sparkles size={13}/> Powered by LocalLens</span>
              <span className="he-preview-category">{basics.category || event.category || "Community event"}</span>
              <h2>{basics.title || event.title || "Untitled event"}</h2>
              {basics.tagline && <p>{basics.tagline}</p>}
            </div>
          </div>
          <div className="he-preview-content">
            <div className="he-preview-main">
              <section className="he-preview-section"><span className="he-preview-eyebrow">ABOUT THIS EVENT</span><h3>What it's all about</h3><p>{basics.description || event.description || "No description provided."}</p>{basics.tags && <div className="he-tags">{String(basics.tags).split(",").map(t => t.trim()).filter(Boolean).map(t => <span key={t}>{t}</span>)}</div>}</section>
              <section className="he-preview-section"><span className="he-preview-eyebrow">EVENT INFORMATION</span><h3>Event details</h3><div className="he-preview-facts">
                <div><CalendarDays/><small>Start date</small><strong>{dateLabel(schedule.startDate)}</strong></div>
                <div><CalendarDays/><small>End date</small><strong>{dateLabel(schedule.endDate)}</strong></div>
                <div><Clock3/><small>Timing</small><strong>{timeLabel(schedule.startTime) || "To be announced"}{schedule.endTime ? ` – ${timeLabel(schedule.endTime)}` : ""}</strong></div>
                <div><Ticket/><small>Entry</small><strong>{price}</strong></div>
                <div><Building2/><small>Format</small><strong>{basics.format || "In person"}</strong></div>
              </div></section>
              {(location.venueName || location.address || location.onlinePlatform) && <section className="he-preview-section"><span className="he-preview-eyebrow">WHERE IT HAPPENS</span><h3>Location & venue</h3><strong>{location.venueName}</strong><p>{[location.address, location.area, location.city, location.state, location.pincode, location.country].filter(Boolean).join(", ") || location.onlinePlatform || "Location details to be announced"}</p>{location.mapsUrl && <a href={location.mapsUrl} target="_blank" rel="noreferrer">Open location <ExternalLink size={14}/></a>}</section>}
              <section className="he-preview-section"><span className="he-preview-eyebrow">YOUR ORGANISER</span><h3>Organised by</h3><strong>{organiser.organisationName || organiser.name || "Event organiser"}</strong>{organiser.designation && <p>{organiser.designation}</p>}{organiser.organisationDescription && <p>{organiser.organisationDescription}</p>}</section>
              {gallery.length > 0 && <section className="he-preview-section"><span className="he-preview-eyebrow">GALLERY</span><h3>Event moments</h3><div className="he-preview-gallery">{gallery.map((url, i) => <img key={`${url}-${i}`} src={url} alt={`Event gallery ${i+1}`}/>)}</div></section>}
              {(policies.cancellationPolicy || policies.codeOfConduct || policies.accessibilityNotes) && <section className="he-preview-section"><span className="he-preview-eyebrow">GOOD TO KNOW</span><h3>Policies & information</h3>{policies.cancellationPolicy && <p><b>Cancellation:</b> {policies.cancellationPolicy}</p>}{policies.codeOfConduct && <p><b>Code of conduct:</b> {policies.codeOfConduct}</p>}{policies.accessibilityNotes && <p><b>Accessibility:</b> {policies.accessibilityNotes}</p>}</section>}
            </div>
            <aside className="he-preview-side"><span className="he-preview-eyebrow">PARTICIPATION</span><h3>Join this event</h3><strong className="he-preview-price">{price}</strong>{registration.capacity && <p>Capacity: {registration.capacity}</p>}{registration.registrationInstructions && <p>{registration.registrationInstructions}</p>}{registration.externalRegistrationUrl && <a className="he-preview-register" href={registration.externalRegistrationUrl} target="_blank" rel="noreferrer">Register now <ExternalLink size={15}/></a>}{registration.registrationRequired === "no" && <p>Open entry — no registration required.</p>}<div className="he-preview-trust"><Sparkles size={17}/><span>Event details as displayed on LocalLens</span></div></aside>
          </div>
        </div>
        <div className="he-preview-footer"><span>Preview mode · This is not a public listing unless approved.</span><button onClick={onEdit}><Pencil size={16}/> Edit event</button></div>
      </section>
    </div>
  );
}

export default function HostedEvents() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All categories");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [attendeeEvent, setAttendeeEvent] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [attendeesLoading, setAttendeesLoading] = useState(false);
  const [attendeesError, setAttendeesError] = useState("");

  useEffect(() => onAuthStateChanged(auth, current => {
    setUser(current);
    setAuthReady(true);
  }), []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setEvents([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    const q = query(collection(db, "events"), where("createdBy", "==", user.uid));
    const unsubscribe = onSnapshot(q, snapshot => {
      const rows = snapshot.docs.map(s => ({ id: s.id, ...s.data() }));
      rows.sort((a, b) => {
        const ta = a.updatedAt?.toMillis?.() || a.createdAt?.toMillis?.() || 0;
        const tb = b.updatedAt?.toMillis?.() || b.createdAt?.toMillis?.() || 0;
        return tb - ta;
      });
      setEvents(rows);
      setLoading(false);
    }, err => {
      console.error("Hosted events query failed:", err);
      setError(err.message || "Unable to load your hosted events.");
      setLoading(false);
    });
    return unsubscribe;
  }, [authReady, user]);

  const filteredEvents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return events.filter(event => {
      const title = event.basics?.title || event.title || "";
      const id = event.eventId || event.id;
      const matchesSearch = !term || title.toLowerCase().includes(term) || String(id).toLowerCase().includes(term);
      const matchesCategory = category === "All categories" || eventCategory(event) === category;
      const info = statusInfo(event);
      const matchesStatus = statusFilter === "All statuses" || info.label === statusFilter;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [events, search, category, statusFilter]);

  const counts = useMemo(() => ({
    total: events.length,
    review: events.filter(e => statusInfo(e).label === "In review").length,
    approved: events.filter(e => statusInfo(e).label === "Approved").length,
    rejected: events.filter(e => statusInfo(e).label === "Rejected").length
  }), [events]);

  const openPreview = async event => {
    setPreviewLoading(true);
    try {
      // Fetch the latest document before showing the owner preview.
      const snap = await getDoc(doc(db, "events", event.id));
      if (!snap.exists()) throw new Error("This event no longer exists.");
      const latest = { id: snap.id, ...snap.data() };
      if (latest.createdBy !== user?.uid) throw new Error("You don't have permission to preview this event.");
      setSelectedEvent(latest);
    } catch (err) {
      setError(err.message || "Unable to open event preview.");
    } finally {
      setPreviewLoading(false);
    }
  };


  const fetchAttendees = async event => {
    if (!user?.uid) {
      setAttendeesError("Please sign in again to view registrations.");
      return;
    }

    setAttendeeEvent(event);
    setAttendees([]);
    setAttendeesError("");
    setAttendeesLoading(true);

    try {
      // The owner constraint is required by the Firestore read rule.
      // Fetches only registrations for this event and this organiser.
      const registrationsQuery = query(
        collection(db, "eventRegistrations"),
        where("eventId", "==", event.id),
        where("eventOwnerUid", "==", user.uid)
      );

      const snapshot = await getDocs(registrationsQuery);
      const rows = snapshot.docs.map(item => ({
        id: item.id,
        ...item.data(),
      }));

      rows.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() || 0;
        const tb = b.createdAt?.toMillis?.() || 0;
        return tb - ta;
      });

      setAttendees(rows);
    } catch (err) {
      console.error("Attendee list fetch failed:", err);
      setAttendeesError(
        err.code === "permission-denied"
          ? "Firestore denied access. Check the eventRegistrations read rule and confirm eventOwnerUid is saved on each registration."
          : err.message || "Unable to fetch event registrations."
      );
    } finally {
      setAttendeesLoading(false);
    }
  };

  const refreshAttendees = () => {
    if (attendeeEvent) fetchAttendees(attendeeEvent);
  };

  const editEvent = event => {
    // Host form must support loading the event ID from this query parameter.
    navigate(`/host?edit=${encodeURIComponent(event.id)}`);
  };

  if (!authReady || (loading && !events.length)) {
    return <div className="he-layout"><DashboardNavbar/><main className="he-main"><div className="he-state"><LoaderCircle className="he-spin" size={30}/><p>Loading your hosted events...</p></div></main></div>;
  }

  if (!user) {
    return <div className="he-layout"><DashboardNavbar/><main className="he-main"><div className="he-state"><AlertCircle size={30}/><h2>Sign in to continue</h2><p>Your hosted events are available after you sign in.</p><Link to="/login">Go to login</Link></div></main></div>;
  }

  return (
    <div className="he-layout">
      <DashboardNavbar/>
      <main className="he-main">
        <div className="he-container">
          <header className="he-heading">
            <div><span className="he-eyebrow"><Sparkles size={14}/> YOUR CONTRIBUTIONS</span><h1>Hosted events</h1><p>Manage the events you've shared with the LocalLens community.</p></div>
            <Link to="/host" className="he-create-button"><Plus size={17}/> Host an event</Link>
          </header>

          <section className="he-stats">
            <article><span>Total events</span><strong>{counts.total}</strong></article>
            <article><span>In review</span><strong>{counts.review}</strong></article>
            <article><span>Approved</span><strong>{counts.approved}</strong></article>
            <article><span>Rejected</span><strong>{counts.rejected}</strong></article>
          </section>

          <section className="he-filter-panel">
            <label className="he-search"><Search size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by event name or Event ID..." /><span><Hash size={13}/> ID supported</span></label>
            <label className="he-select"><SlidersHorizontal size={17}/><select value={category} onChange={e => setCategory(e.target.value)}>{CATEGORY_OPTIONS.map(v => <option key={v}>{v}</option>)}</select></label>
            <label className="he-select"><select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>{["All statuses", "In review", "Approved", "Rejected", "Draft"].map(v => <option key={v}>{v}</option>)}</select></label>
            {(search || category !== "All categories" || statusFilter !== "All statuses") && <button className="he-clear" onClick={() => {setSearch("");setCategory("All categories");setStatusFilter("All statuses");}}>Clear filters</button>}
          </section>

          {error && <div className="he-error"><AlertCircle size={17}/>{error}<button onClick={() => setError("")} aria-label="Dismiss"><X size={15}/></button></div>}
          <div className="he-results-heading"><div><h2>Your event list</h2><p>{filteredEvents.length} {filteredEvents.length === 1 ? "event" : "events"} found</p></div><button className="he-refresh" onClick={() => window.location.reload()}><RefreshCw size={15}/> Refresh</button></div>

          {loading ? <div className="he-state"><LoaderCircle className="he-spin" size={28}/><p>Loading events...</p></div> :
            filteredEvents.length === 0 ? <div className="he-empty"><CalendarDays size={38}/><h3>{events.length ? "No matching events" : "You haven't hosted an event yet"}</h3><p>{events.length ? "Try changing your search or filters." : "Once you create an event, it will appear here with its review status."}</p>{events.length ? <button onClick={() => {setSearch("");setCategory("All categories");setStatusFilter("All statuses");}}>Clear filters</button> : <Link to="/host" className="he-create-button"><Plus size={16}/> Host your first event</Link>}</div> :
            <div className="he-grid">{filteredEvents.map(event => {
              const status = statusInfo(event);
              const title = event.basics?.title || event.title || "Untitled event";
              const image = event.media?.coverImageUrl || event.media?.posterUrl || "";
              const date = event.schedule?.startDate;
              const venue = event.location?.venueName || event.location?.city || "Location to be announced";
              const id = event.eventId || event.id;
              return <article className="he-card" key={event.id}>
                <div className="he-card-image">{image ? <img src={image} alt={title} onError={e => {e.currentTarget.style.display="none";}}/> : <div className="he-card-placeholder"><CalendarDays size={32}/><span>LocalLens event</span></div>}<span className={`he-status ${status.className}`}>{status.label}</span></div>
                <div className="he-card-body">
                  <div className="he-card-category">{eventCategory(event)} <span>·</span> {event.basics?.format || "Event"}</div>
                  <h3>{title}</h3>
                  <p className="he-card-description">{event.basics?.description || event.description || "No event description added yet."}</p>
                  <div className="he-card-meta"><span><CalendarDays size={15}/>{dateLabel(date)}</span><span><MapPin size={15}/>{venue}</span></div>
                  <div className="he-event-id"><span>EVENT ID</span><code>{id}</code><button onClick={() => navigator.clipboard?.writeText(String(id))} title="Copy event ID">Copy</button></div>
                  {event.moderationMessage && <p className="he-moderation-note"><AlertCircle size={14}/>{event.moderationMessage}</p>}
                  {event.verification && (
                    <div className={`he-verification-feedback ${event.verification.decision === "reject" ? "is-rejected" : event.verification.decision === "approve" ? "is-approved" : "is-review"}`}>
                      <div className="he-verification-heading">
                        <ShieldCheck size={15}/>
                        <strong>
                          {event.verification.jobStatus === "queued" || event.verification.jobStatus === "processing"
                            ? "Verification in progress"
                            : event.verification.decision === "reject"
                              ? "Why this event was rejected"
                              : event.verification.decision === "approve"
                                ? "Verification completed"
                                : "Review feedback"}
                        </strong>
                      </div>
                      {Array.isArray(event.verification.reasons) && event.verification.reasons.length > 0 && (
                        <ul>{event.verification.reasons.map((reason, index) => <li key={`${index}-${reason}`}>{reason}</li>)}</ul>
                      )}
                      {Array.isArray(event.verification.riskFlags) && event.verification.riskFlags.length > 0 && (
                        <div className="he-risk-flags"><span>Risk flags</span>{event.verification.riskFlags.map((flag, index) => <small key={`${index}-${flag}`}>{flag}</small>)}</div>
                      )}
                      {event.verification.jobStatus === "failed" && (
                        <p className="he-verification-footnote">Automated verification was unavailable. This event remains in review; it has not been rejected.</p>
                      )}
                    </div>
                  )}
                  <div className="he-card-actions">
                    <button className="he-view-button" onClick={() => openPreview(event)} disabled={previewLoading}><Eye size={16}/> View details</button>
                    <button className="he-edit-button" onClick={() => editEvent(event)}><Pencil size={16}/> Edit</button>
                  </div>
                  {status.label === "Approved" && (
                    <button className="he-attendees-open-button" onClick={() => fetchAttendees(event)}>
                      <Users size={16}/> Attendees list
                    </button>
                  )}
                </div>
              </article>;
            })}</div>
          }
          <footer className="he-footer">LocalLens · Your events, all in one place.</footer>
        </div>
      </main>
      {selectedEvent && <HostedEventPreview event={selectedEvent} onClose={() => setSelectedEvent(null)} onEdit={() => editEvent(selectedEvent)}/>}
      {attendeeEvent && <AttendeesModal event={attendeeEvent} attendees={attendees} loading={attendeesLoading} error={attendeesError} onClose={() => {setAttendeeEvent(null);setAttendees([]);setAttendeesError("");}} onRefresh={refreshAttendees}/>}
      {previewLoading && <div className="he-loading-toast"><LoaderCircle className="he-spin" size={17}/> Opening event preview...</div>}
    </div>
  );
}
