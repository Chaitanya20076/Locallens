
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowUp,
  Sparkles,
  Compass,
  CalendarDays,
  UsersRound,
  UserRound,
  ShieldCheck,
  ExternalLink,
  LoaderCircle,
  Bot,
  MapPin,
  RotateCcw,
  MessageCircle,
  ArrowRight,
} from "lucide-react";

import { auth } from "../../../../firebase";
import "./AIGuide.css";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
).replace(/\/$/, "");

const SUGGESTIONS = [
  {
    icon: CalendarDays,
    title: "Find events near me",
    prompt: "Find upcoming tech events and hackathons in Bengaluru.",
  },
  {
    icon: UsersRound,
    title: "Find teammates",
    prompt: "How can I find teammates for a hackathon on LocalLens?",
  },
  {
    icon: Compass,
    title: "Explore LocalLens",
    prompt: "Explain how LocalLens works and what I can do here.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy & safety",
    prompt: "How does LocalLens protect my privacy?",
  },
];

const NAVIGATION = {
  events: {
    path: "/events",
    label: "Explore events",
  },
  teammate: {
    path: "/teammate",
    label: "Find teammates",
  },
  hostEvent: {
    path: "/host",
    label: "Host an event",
  },
  hostedEvents: {
    path: "/dashboard/hosted-events",
    label: "My hosted events",
  },
  profile: {
    path: "/dashboard/profile",
    label: "My profile",
  },
  dashboard: {
    path: "/dashboard",
    label: "Dashboard",
  },
  terms: {
    path: "/terms",
    label: "Terms of Service",
  },
  privacy: {
    path: "/privacy",
    label: "Privacy Policy",
  },
  about: {
    path: "/about",
    label: "About LocalLens",
  },
  contact: {
    path: "/contact",
    label: "Contact",
  },
};

function getAction(response) {
  // New backend response format: actions array
  if (Array.isArray(response?.actions) && response.actions.length > 0) {
    return response.actions[0];
  }

  // Alternative response formats
  if (response?.action) return response.action;
  if (response?.navigation) return response.navigation;

  // Legacy actionKey support
  const actionKey =
    response?.actionKey ||
    response?.meta?.actionKey;

  if (actionKey && NAVIGATION[actionKey]) {
    return {
      type: "navigate",
      path: NAVIGATION[actionKey].path,
      label: NAVIGATION[actionKey].label,
    };
  }

  return null;
}

function getEventList(data) {
  if (Array.isArray(data?.events)) return data.events;

  if (data?.event) return [data.event];

  if (data?.selectedEvent) return [data.selectedEvent];

  if (Array.isArray(data?.data?.events)) {
    return data.data.events;
  }

  return [];
}

function ActionButton({ action, onClick }) {
  if (!action) return null;

  const label =
    action.label ||
    action.title ||
    "Open";

  return (
    <button
      className="ag-action-button"
      onClick={onClick}
      type="button"
    >
      <span>{label}</span>
      <ArrowRight size={15} />
    </button>
  );
}

function EventCard({ event, onOpen }) {
  const title =
    event.title ||
    event.name ||
    "Local event";

  const source =
    event.source ||
    event.provider ||
    "LocalLens";

  const date =
    event.date ||
    event.startDate ||
    event.deadline;

  const location =
    event.location ||
    event.venue ||
    event.city;

  const url =
    event.eventUrl ||
    event.url ||
    event.link ||
    event.path;

  return (
    <article className="ag-event-card">
      <div className="ag-event-topline">
        <span className="ag-source-pill">{source}</span>

        {date && (
          <span className="ag-event-date">
            {String(date).slice(0, 24)}
          </span>
        )}
      </div>

      <h4>{title}</h4>

      {event.description && (
        <p>{event.description}</p>
      )}

      {location && (
        <div className="ag-event-meta">
          <MapPin size={14} />

          {typeof location === "string"
            ? location
            : [
                location.venue,
                location.city,
              ]
                .filter(Boolean)
                .join(", ")}
        </div>
      )}

      {url && (
        <button
          className="ag-event-open"
          type="button"
          onClick={() => onOpen(event, url)}
        >
          View event
          <ExternalLink size={14} />
        </button>
      )}
    </article>
  );
}

function Message({ item, onAction, onOpenEvent }) {
  const isUser = item.role === "user";

  const action = !isUser
    ? getAction(item)
    : null;

  const events = !isUser
    ? getEventList(item)
    : [];

  return (
    <div
      className={`ag-message-row ${
        isUser ? "user" : "assistant"
      }`}
    >
      {!isUser && (
        <div className="ag-avatar">
          <Sparkles size={17} />
        </div>
      )}

      <div
        className={`ag-message-content ${
          isUser ? "user" : "assistant"
        }`}
      >
        {!isUser && (
          <div className="ag-message-author">
            LocalLens AI
          </div>
        )}

        <div className="ag-message-bubble">
          <p>
            {item.content ||
              item.reply ||
              item.message}
          </p>

          {events.length > 0 && (
            <div className="ag-event-list">
              {events.map((event, index) => (
                <EventCard
                  key={
                    event.sourceRef ||
                    event.id ||
                    index
                  }
                  event={event}
                  onOpen={onOpenEvent}
                />
              ))}
            </div>
          )}

          {action && (
            <ActionButton
              action={action}
              onClick={() => onAction(action)}
            />
          )}

          {item.error && (
            <span className="ag-error-note">
              {item.error}
            </span>
          )}
        </div>
      </div>

      {isUser && (
        <div className="ag-user-avatar">
          <UserRound size={17} />
        </div>
      )}
    </div>
  );
}

export default function AIGuide() {
  const navigate = useNavigate();
  const location = useLocation();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [language, setLanguage] = useState("auto");

  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  // Dashboard calendar can pass a date-specific prompt using ?prompt=...
  // Prefill the composer so the user can review or edit it before sending.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const prompt = params.get("prompt");
    if (!prompt) return;

    setInput(prompt);
    setError("");
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }, [location.search]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, sending]);

  const openEvent = (event, url) => {
    const sourceRef = String(
      event.sourceRef || ""
    ).toLowerCase();

    const source = String(
      event.source || ""
    ).toLowerCase();

    const isExternal =
      event.external === true ||
      sourceRef.startsWith("scrappa:") ||
      sourceRef.startsWith("brabble:") ||
      source === "scrappa" ||
      source === "brabble";

    if (
      !isExternal &&
      (event.path || url?.startsWith("/"))
    ) {
      navigate(event.path || url);
      return;
    }

    if (
      url &&
      /^https?:\/\//i.test(url)
    ) {
      window.open(
        url,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }

    if (
      event.id &&
      !isExternal
    ) {
      navigate(`/events/local/${event.id}`);
    }
  };

  const handleAction = (action) => {
    if (!action) return;

    const path =
      action.path ||
      action.url ||
      action.href;

    if (!path) return;

    if (
      action.external ||
      /^https?:\/\//i.test(path)
    ) {
      window.open(
        path,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }

    navigate(path);
  };

  const sendMessage = async (rawText = input) => {
    const message = rawText.trim();

    if (!message || sending) return;

    setError("");
    setInput("");

    setMessages((current) => [
      ...current,
      {
        role: "user",
        content: message,
      },
    ]);

    setSending(true);

    try {
      const user = auth.currentUser;

      if (!user) {
        throw new Error(
          "Your LocalLens session has expired. Please sign in again."
        );
      }

      const token = await user.getIdToken();

      const history = messages
        .slice(-10)
        .map(({ role, content }) => ({
          role,
          content,
        }));

      const response = await fetch(
        `${API_BASE}/api/ai-guide/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message,
            history,
            language,
          }),
        }
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message ||
            `AI Guide request failed (${response.status}).`
        );
      }

      const reply =
        data.reply ||
        data.response ||
        data.message ||
        "I couldn't generate a response. Please try again.";

      // Preserve the complete backend response.
      // This ensures actions and event results are not lost.
      setMessages((current) => [
        ...current,
        {
          ...data,
          role: "assistant",
          content: reply,
        },
      ]);
    } catch (err) {
      const messageText =
        err.message ||
        "Something went wrong. Please try again.";

      setError(messageText);

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content:
            "I couldn't reach the AI Guide just now. Please check your connection and try again.",
          error: messageText,
        },
      ]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const resetChat = () => {
    setMessages([]);
    setError("");
    setInput("");
  };

  return (
    <main className="ag-page">
      <section className="ag-shell">
        <header className="ag-header">
          <div className="ag-heading">
            <div className="ag-heading-icon">
              <Sparkles size={21} />
            </div>

            <div>
              <div className="ag-eyebrow">
                YOUR LOCAL DISCOVERY ASSISTANT
              </div>

              <h1>AI Guide</h1>

              <p>
                Explore LocalLens, discover events
                and find your next opportunity.
              </p>
            </div>
          </div>

          <div className="ag-header-actions">
            <label className="ag-language-control">
              <span>Reply language</span>
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                aria-label="AI Guide reply language"
                disabled={sending}
              >
                <option value="auto">Auto detect</option>
                <option value="en">English</option>
                <option value="kn">ಕನ್ನಡ</option>
                <option value="hi">हिन्दी</option>
                <option value="te">తెలుగు</option>
                <option value="ta">தமிழ்</option>
                <option value="ml">മലയാളം</option>
                <option value="mr">मराठी</option>
                <option value="bn">বাংলা</option>
                <option value="gu">ગુજરાતી</option>
                <option value="pa">ਪੰਜਾਬੀ</option>
              </select>
            </label>

          <button
            className="ag-reset-button"
            onClick={resetChat}
            type="button"
            title="Start a new chat"
          >
            <RotateCcw size={16} />
            <span>New chat</span>
          </button>
          </div>
        </header>

        <div className="ag-chat-panel">
          <div
            className="ag-messages"
            ref={scrollRef}
          >
            {messages.length === 0 ? (
              <div className="ag-welcome">
                <div className="ag-welcome-orb">
                  <Bot size={32} />
                </div>

                <span className="ag-welcome-kicker">
                  HELLO, EXPLORER
                </span>

                <h2>
                  Where do you want to go next?
                </h2>

                <p>
                  Ask me about events around you,
                  LocalLens features, hosting an event
                  or finding teammates.
                </p>

                <div className="ag-suggestions">
                  {SUGGESTIONS.map(
                    ({ icon: Icon, title, prompt }) => (
                      <button
                        className="ag-suggestion"
                        key={title}
                        onClick={() =>
                          sendMessage(prompt)
                        }
                        type="button"
                      >
                        <span className="ag-suggestion-icon">
                          <Icon size={17} />
                        </span>

                        <span>{title}</span>

                        <ArrowRight
                          size={15}
                          className="ag-suggestion-arrow"
                        />
                      </button>
                    )
                  )}
                </div>
              </div>
            ) : (
              <div className="ag-thread">
                {messages.map((item, index) => (
                  <Message
                    key={`${item.role}-${index}`}
                    item={item}
                    onAction={handleAction}
                    onOpenEvent={openEvent}
                  />
                ))}

                {sending && (
                  <div className="ag-message-row assistant">
                    <div className="ag-avatar">
                      <Sparkles size={17} />
                    </div>

                    <div className="ag-typing">
                      <span />
                      <span />
                      <span />
                      <em>
                        LocalLens AI is thinking
                      </em>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {error && (
            <div
              className="ag-inline-error"
              role="status"
            >
              {error}
            </div>
          )}

          <form
            className="ag-composer"
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage();
            }}
          >
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) =>
                setInput(event.target.value)
              }
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey
                ) {
                  event.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Ask LocalLens anything..."
              rows={1}
              aria-label="Message AI Guide"
              disabled={sending}
            />

            <button
              className="ag-send-button"
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send message"
            >
              {sending ? (
                <LoaderCircle
                  size={19}
                  className="ag-spin"
                />
              ) : (
                <ArrowUp size={20} />
              )}
            </button>
          </form>

          <div className="ag-disclaimer">
            <MessageCircle size={12} />
            AI can make mistakes. Verify event details
            before making plans.
          </div>
        </div>
      </section>
    </main>
  );
}
