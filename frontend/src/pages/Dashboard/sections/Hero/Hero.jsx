
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Compass,
  MapPin,
  Sparkles,
  UserRound,
  Zap,
} from "lucide-react";

import { auth, db } from "../../../../firebase";
import "./Hero.css";

const welcomeMessages = [
  "Your city has something waiting for you.",
  "A new experience could be just around the corner.",
  "Make today a little more interesting.",
  "There's more to Bengaluru than meets the eye.",
  "Your next favourite memory starts here.",
];

// Mirrors the 15 completion checks used on the Profile page.
const getProfileCompletion = (profile) => {
  if (!profile) return 0;

  const completionItems = [
    Boolean(profile.name),
    Boolean(profile.email),
    Boolean(profile.tagline),
    Boolean(profile.bio),
    Boolean(profile.phone),
    Boolean(profile.city),
    Boolean(profile.college),
    Boolean(profile.course),
    Boolean(profile.studyYear),
    Array.isArray(profile.interests) && profile.interests.length > 0,
    Boolean(profile.preferredRole),
    Array.isArray(profile.skills) && profile.skills.length > 0,
    Boolean(profile.github || profile.linkedin || profile.portfolio),
    Boolean(profile.photoURL),
    Boolean(profile.resumeURL),
  ];

  return Math.round(
    (completionItems.filter(Boolean).length / completionItems.length) * 100
  );
};

const getFirstName = (name) => {
  if (!name) return "Explorer";
  return name.trim().split(/\s+/)[0];
};

const formatDate = () =>
  new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

export default function Hero() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [messageIndex, setMessageIndex] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex((current) => (current + 1) % welcomeMessages.length);
    }, 4500);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;
    let unsubscribeProfile = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      if (!user) {
        if (active) {
          setProfile(null);
          setError("Please sign in to view your dashboard.");
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError("");

      const profileRef = doc(db, "users", user.uid);

      // Listen to this user's Firestore document in real time.
      unsubscribeProfile = onSnapshot(
        profileRef,
        (snapshot) => {
          if (!active) return;

          const firestoreProfile = snapshot.exists() ? snapshot.data() : {};

          setProfile({
            ...firestoreProfile,
            uid: user.uid,
            email: firestoreProfile.email || user.email || "",
            name: firestoreProfile.name || user.displayName || "",
            interests: Array.isArray(firestoreProfile.interests)
              ? firestoreProfile.interests
              : [],
            skills: Array.isArray(firestoreProfile.skills)
              ? firestoreProfile.skills
              : [],
            registeredEvents: Array.isArray(firestoreProfile.registeredEvents)
              ? firestoreProfile.registeredEvents
              : [],
            recentActivity: Array.isArray(firestoreProfile.recentActivity)
              ? firestoreProfile.recentActivity
              : [],
          });

          setError("");
          setLoading(false);
        },
        (err) => {
          console.error("Dashboard Firestore listener failed:", err);
          if (!active) return;
          setProfile(null);
          setError(
            "We couldn't load your profile from Firestore. Check your connection and Firestore rules."
          );
          setLoading(false);
        }
      );
    });

    return () => {
      active = false;
      if (unsubscribeProfile) unsubscribeProfile();
      unsubscribeAuth();
    };
  }, []);

  const firstName = getFirstName(profile?.name);
  const completion = getProfileCompletion(profile);

  const registeredEvents = Array.isArray(profile?.registeredEvents)
    ? profile.registeredEvents
    : [];

  const recentActivity = Array.isArray(profile?.recentActivity)
    ? profile.recentActivity.slice(0, 3)
    : [];

  const hasRegisteredEvents = registeredEvents.length > 0;

  if (loading) {
    return (
      <main className="dashboard-hero-page">
        <div className="dh-loading">
          <span className="dh-loader" />
          <p>Getting your LocalLens ready...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="dashboard-hero-page">
      {/* Page heading */}
      <div className="dh-topline">
        <div>
          <span className="dh-date">
            <Clock3 size={14} />
            {formatDate()}
          </span>
          <p className="dh-location">
            <MapPin size={14} />
            Your city, your experiences
          </p>
        </div>

        <div className="dh-status">
          <span className="dh-status-dot" />
          LocalLens is ready
        </div>
      </div>

      {error && <p className="dh-error">{error}</p>}

      {/* Main welcome hero */}
      <section className="dh-welcome">
        <div className="dh-welcome-content">
          <div className="dh-welcome-kicker">
            <Sparkles size={15} />
            YOUR LOCAL JOURNEY STARTS HERE
          </div>

          <h1>
            Welcome back,
            <br />
            <span>{firstName}.</span>
          </h1>

          <div className="dh-message-wrap" key={messageIndex}>
            <p className="dh-changing-message">
              {welcomeMessages[messageIndex]}
            </p>
          </div>

          <div className="dh-welcome-actions">
            <Link to="/events" className="dh-primary-btn">
              Explore events
              <ArrowUpRight size={18} />
            </Link>

            <Link to="/local-guide" className="dh-secondary-btn">
              Meet LocalGuide
              <Compass size={17} />
            </Link>
          </div>
        </div>

        <div className="dh-visual" aria-hidden="true">
          <div className="dh-orbit dh-orbit-one" />
          <div className="dh-orbit dh-orbit-two" />
          <div className="dh-orbit dh-orbit-three" />

          <div className="dh-orbit-dot dh-dot-one" />
          <div className="dh-orbit-dot dh-dot-two" />
          <div className="dh-orbit-dot dh-dot-three" />

          <div className="dh-visual-center">
            <Compass size={66} strokeWidth={1.25} />
            <span>EXPLORE</span>
          </div>

          <div className="dh-float-card dh-float-top">
            <Sparkles size={15} />
            <span>Discover something new</span>
          </div>

          <div className="dh-float-card dh-float-bottom">
            <MapPin size={15} />
            <span>Bengaluru, India</span>
          </div>
        </div>
      </section>

      {/* Profile completion */}
      {completion < 100 && (
        <section className="dh-profile-card">
          <div className="dh-profile-icon">
            <UserRound size={22} />
          </div>

          <div className="dh-profile-main">
            <div className="dh-profile-heading">
              <div>
                <span className="dh-section-eyebrow">
                  YOUR PROFILE
                </span>
                <h2>You're {completion}% there, {firstName}!</h2>
              </div>

              <strong>{completion}%</strong>
            </div>

            <p>
              A little more about you helps LocalLens make your experience
              more relevant. Complete your profile to get started.
            </p>

            <div
              className="dh-progress-track"
              role="progressbar"
              aria-valuenow={completion}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Profile completion"
            >
              <span style={{ width: `${completion}%` }} />
            </div>
          </div>

          <Link to="/dashboard/profile" className="dh-profile-btn">
            Update profile
            <ArrowRight size={17} />
          </Link>
        </section>
      )}

      {completion === 100 && (
        <section className="dh-profile-complete">
          <CheckCircle2 size={19} />
          <span>Your profile is complete. You're all set, {firstName}!</span>
          <Link to="/dashboard/profile">View profile</Link>
        </section>
      )}

      {/* User overview cards */}
      <section className="dh-overview">
        <div className="dh-section-heading">
          <div>
            <span className="dh-section-eyebrow">YOUR LOCAL LENS</span>
            <h2>A little overview</h2>
          </div>
          <span className="dh-heading-note">Your journey, at a glance</span>
        </div>

        <div className="dh-stat-grid">
          <article className="dh-stat-card">
            <div className="dh-stat-top">
              <span className="dh-stat-icon orange">
                <CalendarDays size={20} />
              </span>
              <span className="dh-stat-label">EVENTS</span>
            </div>

            <strong className="dh-stat-number">
              {registeredEvents.length}
            </strong>

            <p>
              {hasRegisteredEvents
                ? "Experiences on your list"
                : "Your next experience starts here"}
            </p>

            <Link to="/events" className="dh-stat-link">
              {hasRegisteredEvents ? "Check them out" : "Find an event"}
              <ArrowUpRight size={15} />
            </Link>
          </article>

          <article className="dh-stat-card">
            <div className="dh-stat-top">
              <span className="dh-stat-icon navy">
                <UserRound size={20} />
              </span>
              <span className="dh-stat-label">PROFILE</span>
            </div>

            <strong className="dh-stat-number">{completion}%</strong>

            <p>
              {completion === 100
                ? "Your profile is looking great"
                : "Your profile completion"}
            </p>

            <Link to="/dashboard/profile" className="dh-stat-link">
              {completion === 100 ? "View profile" : "Complete profile"}
              <ArrowUpRight size={15} />
            </Link>
          </article>

          <article className="dh-stat-card">
            <div className="dh-stat-top">
              <span className="dh-stat-icon peach">
                <Compass size={20} />
              </span>
              <span className="dh-stat-label">DISCOVERY</span>
            </div>

            <strong className="dh-stat-word">Explore</strong>

            <p>Find experiences happening around your city.</p>

            <Link to="/local-guide" className="dh-stat-link">
              Open LocalGuide
              <ArrowUpRight size={15} />
            </Link>
          </article>
        </div>
      </section>

      {/* Events section */}
      <section className="dh-events-section">
        <div className="dh-section-heading">
          <div>
            <span className="dh-section-eyebrow">MADE FOR YOUR NEXT PLAN</span>
            <h2>Your events</h2>
          </div>

          <Link to="/events" className="dh-view-all">
            Explore all events <ArrowRight size={16} />
          </Link>
        </div>

        {hasRegisteredEvents ? (
          <div className="dh-event-list">
            {registeredEvents.slice(0, 3).map((event, index) => {
              const eventId =
                typeof event === "string" ? event : event.id || index;

              const eventName =
                typeof event === "string"
                  ? "Registered event"
                  : event.title || event.name || "Your event";

              return (
                <article className="dh-event-row" key={eventId}>
                  <div className="dh-event-icon">
                    <CalendarDays size={21} />
                  </div>

                  <div className="dh-event-info">
                    <strong>{eventName}</strong>
                    <span>
                      {typeof event === "object"
                        ? event.date || "Event details"
                        : "View event details"}
                    </span>
                  </div>

                  <Link
                    to={typeof event === "object" && event.id
                      ? `/events/${event.id}`
                      : "/events"}
                    aria-label={`View ${eventName}`}
                  >
                    <ArrowUpRight size={19} />
                  </Link>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="dh-empty-events">
            <div className="dh-empty-art">
              <div className="dh-empty-orbit" />
              <CalendarDays size={35} />
              <Sparkles className="dh-empty-sparkle" size={19} />
            </div>

            <div className="dh-empty-copy">
              <span className="dh-empty-label">
                YOUR NEXT STORY IS OUT THERE
              </span>
              <h3>No events on your list. Yet.</h3>
              <p>
                From weekend festivals to exciting workshops, there's
                always something worth stepping out for.
              </p>

              <Link to="/events" className="dh-empty-btn">
                Find your first event
                <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Activity section */}
      <section className="dh-activity-section">
        <div className="dh-section-heading">
          <div>
            <span className="dh-section-eyebrow">YOUR RECENT UPDATES</span>
            <h2>What's happening</h2>
          </div>
        </div>

        {recentActivity.length > 0 ? (
          <div className="dh-activity-list">
            {recentActivity.map((activity, index) => (
              <article className="dh-activity-row" key={activity.id || index}>
                <span className="dh-activity-icon">
                  <Zap size={17} />
                </span>
                <div>
                  <strong>
                    {activity.title || activity.message || "LocalLens update"}
                  </strong>
                  <p>
                    {activity.description || activity.time || "Recently"}
                  </p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="dh-activity-empty">
            <div className="dh-activity-empty-icon">
              <Sparkles size={20} />
            </div>
            <div>
              <strong>Your journey is just getting started.</strong>
              <p>
                Your registrations and future LocalLens activity will
                appear here as you explore the platform.
              </p>
            </div>
          </div>
        )}
      </section>

      <footer className="dh-footer">
        <span>Made for curious minds.</span>
        <span>LocalLens <span className="dh-footer-dot">●</span> Discover more.</span>
      </footer>
    </main>
  );
}
