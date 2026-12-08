import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  ExternalLink,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  UserRoundPlus,
  X,
  LockKeyhole,
  CheckCircle2,
  UserCheck,
  MessageCircle,
  Send,
} from "lucide-react";
import DashboardNavbar from "../Navbar/Navbar";
import { auth } from "../../../../firebase";
import "./Teammate.css";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
).replace(/\/$/, "");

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

  if (Number.isNaN(date.getTime())) return "Date to be announced";

  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getEvent(search) {
  return search?.eventSnapshot || search?.event || {};
}

function statusLabel(search) {
  if (search?.status === "closed") return "Search closed";
  if ((search?.matches || []).length > 0) return "Matches found";
  if (search?.status === "matches_found") return "Matches found";
  return "Searching";
}


/* ---------- Chat helpers ---------- */

// Chat stays open until the end of the event date (the event deadline).
function getChatDeadline(event) {
  const value = event?.date;
  if (!value) return null;

  let date;
  if (typeof value?.toDate === "function") {
    date = value.toDate();
  } else if (typeof value?._seconds === "number") {
    date = new Date(value._seconds * 1000);
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    const [y, m, d] = String(value).split("-").map(Number);
    date = new Date(y, m - 1, d);
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) return null;
  date.setHours(23, 59, 59, 999);
  return date.getTime();
}

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatTimeLeft(ms) {
  const mins = Math.floor(ms / 60000);
  const days = Math.floor(mins / 1440);
  const hours = Math.floor((mins % 1440) / 60);
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${mins % 60}m left`;
  return `${Math.max(mins, 1)}m left`;
}

/* ---------- Chat window (messages live only in memory) ---------- */

function ChatWindow({ profile, deadline, messages, status, onSend, onClose }) {
  const [text, setText] = useState("");
  const [now, setNow] = useState(Date.now());
  const endRef = useRef(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const expired = !deadline || now >= deadline;
  const disabled = expired || status !== "ready";

  const submit = (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || disabled) return;
    onSend(value);
    setText("");
  };

  return (
    <div className="ll-chat-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="ll-chat-window" onClick={(e) => e.stopPropagation()}>
        <div className="ll-chat-header">
          <div className="ll-chat-avatar">
            {profile.photoURL ? <img src={profile.photoURL} alt="" /> : <Users size={20} />}
          </div>
          <div className="ll-chat-header-info">
            <strong>{profile.name || "LocalLens member"}</strong>
            <span>
              {expired
                ? "Chat closed"
                : status === "ready"
                  ? `Chat closes with the event • ${formatTimeLeft(deadline - now)}`
                  : status === "error"
                    ? "Connection problem"
                    : "Connecting..."}
            </span>
          </div>
          <button type="button" className="ll-chat-close" onClick={onClose} aria-label="Close chat">
            <X size={18} />
          </button>
        </div>

        <div className="ll-chat-body">
          <div className="ll-chat-notice">
            <LockKeyhole size={13} /> Messages are delivered even if your teammate is
            offline, and are deleted after the event.
          </div>

          {messages.map((m) => (
            <div key={m.id} className={`ll-chat-bubble ${m.mine ? "is-mine" : "is-theirs"}`}>
              <p>{m.text}</p>
              <span>{formatTime(m.ts)}</span>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {expired ? (
          <div className="ll-chat-closed">
            The event deadline has passed, so this chat is now closed.
          </div>
        ) : (
          <form className="ll-chat-input" onSubmit={submit}>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={status === "ready" ? "Type a message" : "Connecting..."}
              maxLength={1000}
              disabled={disabled}
              autoFocus
            />
            <button type="submit" disabled={disabled || !text.trim()} aria-label="Send message">
              <Send size={18} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function Teammate() {
  const location = useLocation();
  const navigate = useNavigate();

  const [searches, setSearches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState("");
  const [respondingId, setRespondingId] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [retryingId, setRetryingId] = useState("");

  // ---- Chat state (history is saved in Firestore by the backend) ----
  const [activeChatId, setActiveChatId] = useState("");
  const [messagesByMatch, setMessagesByMatch] = useState({});
  const [unreadByMatch, setUnreadByMatch] = useState({});
  const [chatStatus, setChatStatus] = useState({}); // matchId -> connecting | ready | error
  const [clock, setClock] = useState(Date.now());
  const socketRef = useRef(null);
  const joinedRef = useRef(new Set());
  const activeChatRef = useRef("");

  const loadSearches = useCallback(async ({ quiet = false } = {}) => {
    const user = auth.currentUser;

    if (!user) {
      setError("Please sign in to view your matchmaking searches.");
      setLoading(false);
      return;
    }

    if (quiet) setRefreshing(true);
    else setLoading(true);

    try {
      const token = await user.getIdToken();
      const response = await fetch(`${API_BASE}/api/team-matching/my-searches`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(data.message || `Could not load searches (${response.status}).`);
      }

      const nextSearches = Array.isArray(data.searches) ? data.searches : [];
      setSearches(nextSearches);
      setError("");
    } catch (err) {
      console.error("Loading teammate searches failed:", err);
      setError(err.message || "Unable to load your searches.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSearches();
  }, [loadSearches]);

  // Poll while at least one active search is still waiting for matches.
  useEffect(() => {
    const hasSearching = searches.some(
      (search) =>
        !["closed", "cancelled"].includes(search.status) &&
        !(search.matches || []).length
    );

    if (!hasSearching) return undefined;

    const timer = window.setInterval(() => {
      loadSearches({ quiet: true });
    }, 7000);

    return () => window.clearInterval(timer);
  }, [searches, loadSearches]);

  // The event form navigates here after the backend creates the search.
  // Reload from the backend rather than trusting navigation state as the source of truth.
  useEffect(() => {
    if (location.state?.searchInitiated) {
      loadSearches();
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, loadSearches, navigate]);

  const activeSearchCount = useMemo(
    () => searches.filter((item) => !["closed", "cancelled"].includes(item.status)).length,
    [searches]
  );

  const refreshOneSearch = async (searchId) => {
    const user = auth.currentUser;
    if (!user) return;

    setRetryingId(searchId);
    setActionMessage("");

    try {
      const token = await user.getIdToken();
      const response = await fetch(
        `${API_BASE}/api/team-matching/search/${encodeURIComponent(searchId)}/matches`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Could not refresh match results.");
      }

      await loadSearches({ quiet: true });
      setActionMessage(
        (data.matches || []).length
          ? "Your latest matches have been loaded."
          : "No matches yet. Your search is still active."
      );
    } catch (err) {
      setActionMessage(err.message || "Unable to refresh this search.");
    } finally {
      setRetryingId("");
    }
  };


  /* ==========================================
     CHAT (Socket.IO + Firestore history)
  ========================================== */

  useEffect(() => {
    activeChatRef.current = activeChatId;
  }, [activeChatId]);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  // Every connected match whose event deadline hasn't passed yet.
  const chatMatches = useMemo(() => {
    const list = [];
    searches.forEach((search) => {
      const deadline = getChatDeadline(getEvent(search));
      (search.matches || []).forEach((match) => {
        if (match.status === "connected" && deadline && clock < deadline) {
          list.push({ matchId: match.id, deadline });
        }
      });
    });
    return list;
  }, [searches, clock]);

  const chatMatchKey = chatMatches.map((m) => m.matchId).join(",");

  const mergeMessages = (existing = [], incoming = []) => {
    const map = new Map();
    [...existing, ...incoming].forEach((m) => map.set(m.id, m));
    return [...map.values()].sort((a, b) => a.ts - b.ts);
  };

  const loadHistory = useCallback((socket, matchId) => {
    const myUid = auth.currentUser?.uid;
    socket.emit("chat:history", { matchId }, (ack) => {
      if (!ack?.ok) return;
      const history = (ack.messages || []).map((m) => ({ ...m, mine: m.from === myUid }));
      setMessagesByMatch((prev) => ({
        ...prev,
        [matchId]: mergeMessages(prev[matchId], history),
      }));
    });
  }, []);

  const joinRoom = useCallback((socket, matchId) => {
    setChatStatus((prev) => ({ ...prev, [matchId]: "connecting" }));
    socket.emit("chat:join", { matchId }, (ack) => {
      if (ack?.ok) {
        joinedRef.current.add(matchId);
        setChatStatus((prev) => ({ ...prev, [matchId]: "ready" }));
        if (activeChatRef.current === matchId) {
          loadHistory(socket, matchId);
          socket.emit("chat:read", { matchId });
        }
      } else {
        joinedRef.current.delete(matchId);
        setChatStatus((prev) => ({ ...prev, [matchId]: "error" }));
      }
    });
  }, [loadHistory]);

  // One socket for the page; it listens for messages on all connected matches
  // so the unread counter works even while the chat window is closed.
  useEffect(() => {
    if (!chatMatches.length) return undefined;

    let cancelled = false;

    (async () => {
      const user = auth.currentUser;
      if (!user || cancelled) return;

      if (!socketRef.current) {
        const socket = io(API_BASE, {
          transports: ["websocket", "polling"],
          auth: async (cb) => {
            try {
              cb({ token: await auth.currentUser.getIdToken() });
            } catch {
              cb({ token: "" });
            }
          },
        });

        socket.on("connect", () => {
          joinedRef.current.clear();
          chatMatches.forEach(({ matchId }) => joinRoom(socket, matchId));
        });

        socket.on("connect_error", () => {
          chatMatches.forEach(({ matchId }) =>
            setChatStatus((prev) => ({ ...prev, [matchId]: "error" }))
          );
        });

        socket.on("chat:message", (msg) => {
          if (!msg?.matchId) return;
          setMessagesByMatch((prev) => ({
            ...prev,
            [msg.matchId]: [...(prev[msg.matchId] || []), { ...msg, mine: false }],
          }));
          if (activeChatRef.current === msg.matchId) {
            socketRef.current?.emit("chat:read", { matchId: msg.matchId });
          } else {
            setUnreadByMatch((prev) => ({
              ...prev,
              [msg.matchId]: (prev[msg.matchId] || 0) + 1,
            }));
          }
        });

        socket.on("chat:closed", ({ matchId }) => {
          joinedRef.current.delete(matchId);
          setChatStatus((prev) => ({ ...prev, [matchId]: "error" }));
        });

        socketRef.current = socket;
      } else if (socketRef.current.connected) {
        chatMatches.forEach(({ matchId }) => {
          if (!joinedRef.current.has(matchId)) joinRoom(socketRef.current, matchId);
        });
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatMatchKey, joinRoom]);

  // Disconnect when leaving the page.
  useEffect(
    () => () => {
      socketRef.current?.disconnect();
      socketRef.current = null;
    },
    []
  );

  const openChat = (matchId) => {
    setActiveChatId(matchId);
    setUnreadByMatch((prev) => ({ ...prev, [matchId]: 0 }));
    const socket = socketRef.current;
    if (!socket?.connected) return;

    const afterJoin = () => {
      loadHistory(socket, matchId);
      socket.emit("chat:read", { matchId });
    };

    if (joinedRef.current.has(matchId)) {
      afterJoin();
    } else {
      setChatStatus((prev) => ({ ...prev, [matchId]: "connecting" }));
      socket.emit("chat:join", { matchId }, (ack) => {
        if (ack?.ok) {
          joinedRef.current.add(matchId);
          setChatStatus((prev) => ({ ...prev, [matchId]: "ready" }));
          afterJoin();
        } else {
          setChatStatus((prev) => ({ ...prev, [matchId]: "error" }));
        }
      });
    }
  };

  // Unread counts come from the backend, so messages sent while you were
  // offline still show up as a notification.
  useEffect(() => {
    setUnreadByMatch(() => {
      const next = {};
      searches.forEach((search) =>
        (search.matches || []).forEach((match) => {
          next[match.id] =
            match.id === activeChatRef.current ? 0 : Number(match.unreadCount) || 0;
        })
      );
      return next;
    });
  }, [searches]);

  const closeChat = () => setActiveChatId("");

  // Reading messages while the window is open keeps the counter at zero.
  useEffect(() => {
    if (activeChatId && unreadByMatch[activeChatId]) {
      setUnreadByMatch((prev) => ({ ...prev, [activeChatId]: 0 }));
    }
  }, [activeChatId, unreadByMatch]);

  const sendChatMessage = (matchId, text) => {
    const socket = socketRef.current;
    if (!socket?.connected) return;

    socket.emit("chat:message", { matchId, text }, (ack) => {
      if (!ack?.ok) {
        setActionMessage(ack?.message || "Message could not be sent.");
        return;
      }
      setMessagesByMatch((prev) => ({
        ...prev,
        [matchId]: [...(prev[matchId] || []), { ...ack.message, mine: true }],
      }));
    });
  };

  const totalUnread = Object.values(unreadByMatch).reduce((a, b) => a + b, 0);

  const activeChat = useMemo(() => {
    if (!activeChatId) return null;
    for (const search of searches) {
      const match = (search.matches || []).find((m) => m.id === activeChatId);
      if (match) {
        return { match, deadline: getChatDeadline(getEvent(search)) };
      }
    }
    return null;
  }, [activeChatId, searches]);

  const respondToMatch = async (matchId, action) => {
    const user = auth.currentUser;
    if (!user) return;

    setRespondingId(matchId);
    setActionMessage("");

    try {
      const token = await user.getIdToken();
      const response = await fetch(
        `${API_BASE}/api/team-matching/matches/${encodeURIComponent(matchId)}/respond`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ action }),
        }
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Could not update this match.");
      }

      setActionMessage(data.message || "Your response has been saved.");
      await loadSearches({ quiet: true });
    } catch (err) {
      setActionMessage(err.message || "Unable to respond to this match.");
    } finally {
      setRespondingId("");
    }
  };

  return (
    <div className="ll-teammate-layout">
      <DashboardNavbar />

      <main className="ll-teammate-main">
        <div className="ll-teammate-container">
          <button
            type="button"
            className="ll-teammate-back"
            onClick={() => navigate("/events")}
          >
            <ArrowLeft size={17} />
            Back to events
          </button>

          <header className="ll-teammate-heading">
            <div>
              <span className="ll-teammate-eyebrow">
                <Sparkles size={14} /> LOCALLENS MATCHMAKING
              </span>
              <h1>Your people are out there.</h1>
              <p>
                Track your teammate and event-buddy searches. We'll keep checking
                for people looking for the same event.
              </p>
            </div>
            <div className="ll-teammate-heading-icon">
              <Users size={30} />
            </div>
          </header>

          <section className="ll-teammate-section">
            <div className="ll-teammate-section-title">
              <div>
                <span className="ll-teammate-section-eyebrow">YOUR ACTIVITY</span>
                <h2>Submitted searches</h2>
              </div>
              <div className="ll-teammate-toolbar">
                <span className="ll-teammate-count">
                  {activeSearchCount} active
                </span>
                <button
                  type="button"
                  className="ll-teammate-refresh"
                  onClick={() => loadSearches({ quiet: true })}
                  disabled={refreshing}
                  aria-label="Refresh searches"
                >
                  <RefreshCw size={15} className={refreshing ? "ll-spin" : ""} />
                  Refresh
                </button>
              </div>
            </div>

            {actionMessage && (
              <div className="ll-teammate-inline-message" role="status">
                {actionMessage}
              </div>
            )}

            {error && (
              <div className="ll-teammate-error" role="alert">
                <p>{error}</p>
                <button type="button" onClick={() => loadSearches()}>
                  Try again
                </button>
              </div>
            )}

            {loading ? (
              <div className="ll-teammate-loading">
                <div className="ll-teammate-loader-orbit">
                  <span />
                  <Users size={29} />
                </div>
                <h3>Loading your searches</h3>
                <p>Getting your latest matchmaking activity...</p>
              </div>
            ) : searches.length ? (
              <div className="ll-teammate-search-list">
                {searches.map((search) => {
                  const event = getEvent(search);
                  const isBuddy = search.searchType === "event-buddy";
                  const matches = Array.isArray(search.matches) ? search.matches : [];
                  const isExpanded = expandedId === search.id;
                  const isClosed = search.status === "closed";
                  const found = matches.length > 0;
                  const searching = !isClosed && !found;

                  return (
                    <article className="ll-teammate-event-card" key={search.id}>
                      <div className="ll-teammate-event-image">
                        {event.image ? (
                          <img src={event.image} alt={event.title || "Event"} />
                        ) : (
                          <div className="ll-teammate-image-placeholder">
                            {isBuddy ? <UserRoundPlus size={34} /> : <Users size={34} />}
                            <span>LocalLens event</span>
                          </div>
                        )}
                        <span className="ll-teammate-image-badge">
                          {isBuddy ? "EVENT BUDDY" : "TEAMMATE SEARCH"}
                        </span>
                      </div>

                      <div className="ll-teammate-event-content">
                        <div className="ll-teammate-card-topline">
                          <span className="ll-teammate-source">
                            {event.source || search.eventSource || "Event"}
                          </span>
                          <span
                            className={`ll-teammate-status ${
                              found ? "is-found" : isClosed ? "is-closed" : "is-searching"
                            }`}
                          >
                            <span className="ll-teammate-status-dot" />
                            {statusLabel(search)}
                          </span>
                        </div>

                        <h3>{event.title || search.eventTitle || "Untitled event"}</h3>

                        <div className="ll-teammate-event-meta">
                          <span><CalendarDays size={15} /> {formatDate(event.date)}</span>
                          <span><MapPin size={15} /> {event.location || "Location to be announced"}</span>
                        </div>

                        <div className="ll-teammate-requirement">
                          <span className="ll-teammate-requirement-label">YOUR REQUIREMENT</span>
                          <p>{search.requirements || "No requirement was provided."}</p>
                        </div>

                        {searching && (
                          <div className="ll-teammate-searching-panel">
                            <div className="ll-teammate-search-animation">
                              <span className="ll-search-pulse pulse-one" />
                              <span className="ll-search-pulse pulse-two" />
                              <span className="ll-search-pulse pulse-three" />
                              <Users size={25} />
                            </div>
                            <div>
                              <strong>Looking for your {isBuddy ? "event buddy" : "teammate"}...</strong>
                              <p>
                                We're checking for other people searching for this
                                same event. This will update automatically.
                              </p>
                            </div>
                          </div>
                        )}

                        {found && (
                          <div className="ll-teammate-found-banner">
                            <CheckCircle2 size={19} />
                            <div>
                              <strong>
                                {matches.length} potential {matches.length === 1 ? "match" : "matches"} found!
                              </strong>
                              <p>Open View details to see their profiles and respond.</p>
                            </div>
                          </div>
                        )}

                        {isClosed && (
                          <div className="ll-teammate-closed-banner">
                            This search is closed. It will no longer be considered for new matches.
                          </div>
                        )}

                        <div className="ll-teammate-card-footer">
                          <div className="ll-teammate-search-note">
                            {found ? <CheckCircle2 size={16} /> : <Search size={16} />}
                            <span>
                              {found
                                ? `${matches.length} potential match${matches.length === 1 ? "" : "es"}`
                                : isClosed
                                  ? "Search ended"
                                  : "Checking for people on this event"}
                            </span>
                          </div>

                          <div className="ll-teammate-actions">
                            {searching && (
                              <button
                                type="button"
                                className="ll-teammate-retry-button"
                                onClick={() => refreshOneSearch(search.id)}
                                disabled={retryingId === search.id}
                              >
                                {retryingId === search.id ? (
                                  <LoaderCircle size={15} className="ll-spin" />
                                ) : (
                                  <RefreshCw size={15} />
                                )}
                                Retry search
                              </button>
                            )}
                            <button
                              type="button"
                              className="ll-teammate-view-button"
                              onClick={() => setExpandedId(isExpanded ? "" : search.id)}
                            >
                              {isExpanded ? "Hide details" : "View details"}
                              {(() => {
                                const cardUnread = matches.reduce(
                                  (sum, m) => sum + (unreadByMatch[m.id] || 0),
                                  0
                                );
                                return cardUnread > 0 ? (
                                  <span className="ll-teammate-chat-badge">
                                    {cardUnread > 99 ? "99+" : cardUnread}
                                  </span>
                                ) : null;
                              })()}
                              <ArrowRight size={16} />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="ll-teammate-details">
                            <div className="ll-teammate-details-heading">
                              <div>
                                <span className="ll-teammate-requirement-label">MATCH RESULTS</span>
                                <h4>People for this event</h4>
                              </div>
                              <span className="ll-teammate-match-count">{matches.length} found</span>
                            </div>

                            {matches.length ? (
                              <div className="ll-teammate-match-list">
                                {matches.map((match) => {
                                  const profile = match.profile || {};
                                  const accepted = match.status === "accepted_by_you";
                                  const connected = match.status === "connected";
                                  const declined = match.status === "declined";

                                  return (
                                    <div className="ll-teammate-match-card" key={match.id}>
                                      <div className="ll-teammate-match-avatar">
                                        {profile.photoURL ? (
                                          <img src={profile.photoURL} alt="" />
                                        ) : (
                                          <Users size={23} />
                                        )}
                                      </div>
                                      <div className="ll-teammate-match-info">
                                        <div className="ll-teammate-match-name-row">
                                          <strong>{profile.name || "LocalLens member"}</strong>
                                          <span className="ll-teammate-score">
                                            {match.compatibilityScore || 0}% match
                                          </span>
                                        </div>
                                        {(profile.college || profile.course || profile.year) && (
                                          <p className="ll-teammate-profile-meta">
                                            {[profile.college, profile.course, profile.year].filter(Boolean).join(" • ")}
                                          </p>
                                        )}
                                        {profile.bio && <p className="ll-teammate-profile-bio">{profile.bio}</p>}
                                        {!!profile.skills?.length && (
                                          <div className="ll-teammate-skill-list">
                                            {profile.skills.slice(0, 6).map((skill) => (
                                              <span key={skill}>{skill}</span>
                                            ))}
                                          </div>
                                        )}
                                        {!!profile.interests?.length && (
                                          <p className="ll-teammate-interests">
                                            Interests: {profile.interests.slice(0, 5).join(", ")}
                                          </p>
                                        )}
                                        <div className="ll-teammate-ai-reason">
                                          <div className="ll-teammate-ai-reason-head">
                                            <Sparkles size={14} />
                                            <span>Why this is a great match</span>
                                          </div>
                                          {typeof match.aiReason === "string" && match.aiReason.trim() ? (
                                            <p className="ll-teammate-ai-reason-text">{match.aiReason.trim()}</p>
                                          ) : (
                                            <p className="ll-teammate-ai-reason-empty">
                                              AI explanation is not available yet
                                            </p>
                                          )}
                                        </div>
                                        <div className="ll-teammate-match-actions">
                                          {connected ? (
                                            <span className="ll-teammate-connected">
                                              <UserCheck size={15} /> Connected
                                            </span>
                                          ) : declined ? (
                                            <span className="ll-teammate-declined">
                                              <X size={15} /> Match declined
                                            </span>
                                          ) : accepted ? (
                                            <span className="ll-teammate-pending">
                                              <Clock3 size={15} /> Waiting for their response
                                            </span>
                                          ) : (
                                            <>
                                              <button
                                                type="button"
                                                className="ll-teammate-accept"
                                                onClick={() => respondToMatch(match.id, "accept")}
                                                disabled={respondingId === match.id}
                                              >
                                                {respondingId === match.id ? <LoaderCircle size={15} className="ll-spin" /> : <Check size={15} />}
                                                Accept
                                              </button>
                                              <button
                                                type="button"
                                                className="ll-teammate-decline"
                                                onClick={() => respondToMatch(match.id, "decline")}
                                                disabled={respondingId === match.id}
                                              >
                                                <X size={15} /> Decline
                                              </button>
                                            </>
                                          )}
                                        </div>
                                        {connected && (() => {
                                          const deadline = getChatDeadline(event);
                                          const chatOpen = !!deadline && clock < deadline;
                                          const unread = unreadByMatch[match.id] || 0;

                                          return (
                                            <>
                                              <div className="ll-teammate-chat-row">
                                                <button
                                                  type="button"
                                                  className="ll-teammate-chat-button"
                                                  onClick={() => openChat(match.id)}
                                                  disabled={!chatOpen}
                                                >
                                                  <MessageCircle size={16} />
                                                  {chatOpen ? "Chat" : "Chat closed"}
                                                  {chatOpen && unread > 0 && (
                                                    <span className="ll-teammate-chat-badge">
                                                      {unread > 99 ? "99+" : unread}
                                                    </span>
                                                  )}
                                                </button>
                                                <span className="ll-teammate-chat-hint">
                                                  {chatOpen
                                                    ? `Available until the event date (${formatDate(event.date)})`
                                                    : "The event deadline has passed."}
                                                </span>
                                              </div>
                                              <p className="ll-teammate-private-note">
                                                <LockKeyhole size={13} /> Both of you accepted. Your chat is private and is deleted after the event.
                                              </p>
                                            </>
                                          );
                                        })()}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="ll-teammate-no-matches">
                                {searching ? (
                                  <>
                                    <div className="ll-teammate-empty-icon"><Search size={25} /></div>
                                    <h4>No matches just yet</h4>
                                    <p>
                                      You're in the queue for this event. When another
                                      eligible user starts a matching search, we'll
                                      check compatibility and show them here.
                                    </p>
                                    <button
                                      type="button"
                                      className="ll-teammate-retry-button"
                                      onClick={() => refreshOneSearch(search.id)}
                                      disabled={retryingId === search.id}
                                    >
                                      <RefreshCw size={15} className={retryingId === search.id ? "ll-spin" : ""} />
                                      Check again
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <h4>No matches available</h4>
                                    <p>This search has been closed.</p>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="ll-teammate-empty">
                <div className="ll-teammate-empty-icon"><Users size={28} /></div>
                <h3>No searches submitted yet</h3>
                <p>
                  Find an event first, then choose Find teammates or Find an event
                  buddy. Your searches and matches will appear here.
                </p>
                <Link to="/events" className="ll-teammate-explore-button">
                  Explore events <ExternalLink size={16} />
                </Link>
              </div>
            )}
          </section>

          <div className="ll-teammate-privacy-note">
            <LockKeyhole size={17} />
            <div>
              <strong>Your privacy matters</strong>
              <p>
                Only basic profile details are shown during matching. Email
                addresses and phone numbers are not displayed.
              </p>
            </div>
          </div>
        </div>
      </main>

      {activeChat && (
        <ChatWindow
          key={activeChatId}
          profile={activeChat.match.profile || {}}
          deadline={activeChat.deadline}
          messages={messagesByMatch[activeChatId] || []}
          status={chatStatus[activeChatId] || "connecting"}
          onSend={(text) => sendChatMessage(activeChatId, text)}
          onClose={closeChat}
        />
      )}
    </div>
  );
}