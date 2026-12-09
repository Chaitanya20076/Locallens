import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import {
  ArrowUp, Sparkles, Compass, CalendarDays, UsersRound, UserRound,
  ShieldCheck, ExternalLink, LoaderCircle, Bot, MapPin, RotateCcw,
  MessageCircle, ArrowRight, LayoutDashboard, ClipboardList, Sun, Moon,
  LogOut, LocateFixed, Menu, X, Copy, RefreshCw
} from "lucide-react";

import { auth } from "../../../../firebase";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./AIGuide.css";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
).replace(/\/$/, "");

const NAV_ITEMS = [
  { label: "Profile", path: "/dashboard/profile", icon: UserRound },
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Events", path: "/events", icon: CalendarDays },
  { label: "Hosted Events", path: "/dashboard/hosted-events", icon: ClipboardList },
  { label: "Teammate", path: "/teammate", icon: UsersRound },
  { label: "AI Guide", path: "/AIguide", icon: Sparkles },
];

const SUGGESTIONS = [
  { icon: CalendarDays, title: "Find events near me", prompt: "Find upcoming tech events and hackathons in Bengaluru." },
  { icon: UsersRound, title: "Find teammates", prompt: "How can I find teammates for a hackathon on LocalLens?" },
  { icon: Compass, title: "Explore LocalLens", prompt: "Explain how LocalLens works and what I can do here." },
  { icon: ShieldCheck, title: "Privacy & safety", prompt: "How does LocalLens protect my privacy?" },
];

const NAVIGATION = {
  events: { path: "/events", label: "Explore events" },
  teammate: { path: "/teammate", label: "Find teammates" },
  hostEvent: { path: "/host", label: "Host an event" },
  hostedEvents: { path: "/dashboard/hosted-events", label: "My hosted events" },
  profile: { path: "/dashboard/profile", label: "My profile" },
  dashboard: { path: "/dashboard", label: "Dashboard" },
  terms: { path: "/terms", label: "Terms of Service" },
  privacy: { path: "/privacy", label: "Privacy Policy" },
  about: { path: "/about", label: "About LocalLens" },
  contact: { path: "/contact", label: "Contact" },
};

function getAction(response) {
  if (Array.isArray(response?.actions) && response.actions.length) return response.actions[0];
  if (response?.action) return response.action;
  if (response?.navigation) return response.navigation;
  const key = response?.actionKey || response?.meta?.actionKey;
  return key && NAVIGATION[key]
    ? { type: "navigate", path: NAVIGATION[key].path, label: NAVIGATION[key].label }
    : null;
}

function getEventList(data) {
  if (Array.isArray(data?.events)) return data.events;
  if (data?.event) return [data.event];
  if (data?.selectedEvent) return [data.selectedEvent];
  if (Array.isArray(data?.data?.events)) return data.data.events;
  return [];
}

function DashboardNavigation() {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [theme, setTheme] = useState(() =>
    localStorage.getItem("locallens-theme") ||
    document.documentElement.getAttribute("data-theme") || "light"
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.body.setAttribute("data-theme", theme);
    localStorage.setItem("locallens-theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme((current) => current === "dark" ? "light" : "dark");
  const logout = async () => {
    if (loggingOut) return;
    try {
      setLoggingOut(true);
      await signOut(auth);
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
      setLoggingOut(false);
    }
  };

  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      <aside className="ag-dash-sidebar">
        <button className="ag-dash-brand" onClick={() => navigate("/dashboard")} aria-label="LocalLens dashboard">
          <span className="ag-dash-brand-icon"><LocateFixed size={24} /></span>
          <span>LocalLens</span>
        </button>
        <div className="ag-dash-divider" />
        <nav className="ag-dash-nav" aria-label="Dashboard navigation">
          {NAV_ITEMS.map(({ label, path, icon: Icon }) => (
            <NavLink key={label} to={path} end={path === "/dashboard"}
              className={({ isActive }) => `ag-dash-link ${isActive ? "active" : ""}`}
              title={label}>
              <Icon size={21} />
              <span className="ag-dash-tooltip">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="ag-dash-bottom">
          <button className="ag-dash-link" onClick={toggleTheme} title="Toggle theme">
            {theme === "dark" ? <Sun size={21} /> : <Moon size={21} />}
            <span className="ag-dash-tooltip">{theme === "dark" ? "Light mode" : "Dark mode"}</span>
          </button>
          <button className="ag-dash-link ag-dash-logout" onClick={logout} disabled={loggingOut} title="Logout">
            <LogOut size={21} />
            <span className="ag-dash-tooltip">Logout</span>
          </button>
        </div>
      </aside>

      <header className="ag-mobile-header">
        <button className="ag-mobile-brand" onClick={() => navigate("/dashboard")}>
          <span className="ag-dash-brand-icon"><LocateFixed size={21} /></span>
          <span>LocalLens</span>
        </button>
        <button className="ag-mobile-menu" onClick={() => setMobileOpen((v) => !v)} aria-label="Toggle navigation">
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      {mobileOpen && (
        <div className="ag-mobile-drawer">
          <nav>
            {NAV_ITEMS.map(({ label, path, icon: Icon }) => (
              <NavLink key={label} to={path} end={path === "/dashboard"} onClick={closeMobile}
                className={({ isActive }) => `ag-mobile-link ${isActive ? "active" : ""}`}>
                <Icon size={19} /> {label}
              </NavLink>
            ))}
          </nav>
          <div className="ag-mobile-actions">
            <button onClick={toggleTheme}>{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />} {theme === "dark" ? "Light mode" : "Dark mode"}</button>
            <button onClick={logout} disabled={loggingOut}><LogOut size={18} /> {loggingOut ? "Logging out..." : "Logout"}</button>
          </div>
        </div>
      )}

      <nav className="ag-mobile-bottom" aria-label="Mobile navigation">
        {NAV_ITEMS.map(({ label, path, icon: Icon }) => (
          <NavLink key={label} to={path} end={path === "/dashboard"}
            className={({ isActive }) => `ag-mobile-bottom-link ${isActive ? "active" : ""}`}>
            <Icon size={19} /><span>{label === "Hosted Events" ? "Hosted" : label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}

function formatEventDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit",
  }).format(date);
}

function MarkdownContent({ content }) {
  return (
    <div className="ag-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noreferrer noopener">{children}</a>
          ),
          pre: ({ children }) => <pre className="ag-code-block">{children}</pre>,
          code: ({ children, className }) => (
            <code className={className || "ag-inline-code"}>{children}</code>
          ),
          table: ({ children }) => (
            <div className="ag-table-wrap"><table>{children}</table></div>
          ),
        }}
      >
        {String(content || "")}
      </ReactMarkdown>
    </div>
  );
}

function EventCard({ event, onOpen }) {
  const title = event.title || event.name || "Local event";
  const source = event.source || event.provider || "LocalLens";
  const date = event.date || event.startDate || event.deadline;
  const location = event.location || event.venue || event.city;
  const url = event.eventUrl || event.url || event.link || event.path;

  return (
    <article className="ag-event-card">
      <div className="ag-event-topline">
        <span className="ag-source-pill">{source}</span>
        {date && <span className="ag-event-date">{formatEventDate(date)}</span>}
      </div>
      <h4>{title}</h4>
      {event.description && (
        <details className="ag-event-description">
          <summary>Event overview</summary>
          <p>{event.description}</p>
        </details>
      )}
      {location && <div className="ag-event-meta"><MapPin size={14} />
        {typeof location === "string" ? location : [location.venue, location.city].filter(Boolean).join(", ")}
      </div>}
      {url && <button className="ag-event-open" type="button" onClick={() => onOpen(event, url)}>
        View event <ExternalLink size={14} />
      </button>}
    </article>
  );
}

function Message({ item, onAction, onOpenEvent, onCopy, onRegenerate, isLastAssistant }) {
  const isUser = item.role === "user";
  const action = !isUser ? getAction(item) : null;
  const events = !isUser ? getEventList(item) : [];
  const content = item.content || item.reply || item.message || "";

  return (
    <div className={`ag-message-row ${isUser ? "user" : "assistant"}`}>
      {!isUser && <div className="ag-avatar"><Sparkles size={17} /></div>}
      <div className={`ag-message-content ${isUser ? "user" : "assistant"}`}>
        {!isUser && <div className="ag-message-author">LocalLens AI <span>· Assistant</span></div>}
        <div className="ag-message-bubble">
          <MarkdownContent content={content} />
          {events.length > 0 && <div className="ag-event-list">
            {events.map((event, index) => <EventCard key={event.sourceRef || event.id || index} event={event} onOpen={onOpenEvent} />)}
          </div>}
          {action && <button className="ag-action-button" onClick={() => onAction(action)} type="button">
            {action.label || action.title || "Open"} <ArrowRight size={15} />
          </button>}
          {item.error && <span className="ag-error-note">{item.error}</span>}
          {!isUser && <div className="ag-message-tools">
            <button type="button" title="Copy response" onClick={() => onCopy(content)}><Copy size={14} /></button>
            {isLastAssistant && <button type="button" title="Regenerate response" onClick={onRegenerate}><RefreshCw size={14} /></button>}
          </div>}
        </div>
      </div>
      {isUser && <div className="ag-user-avatar"><UserRound size={17} /></div>}
    </div>
  );
}

export default function AIGuide() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const lastUserPrompt = useRef("");

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const openEvent = (event, url) => {
    const sourceRef = String(event.sourceRef || "").toLowerCase();
    const source = String(event.source || event.provider || "").toLowerCase();
    const external = event.external === true || sourceRef.startsWith("scrappa:") ||
      sourceRef.startsWith("brabble:") || source === "scrappa" || source === "brabble";
    if (!external && (event.path || url?.startsWith("/"))) {
      navigate(event.path || url);
    } else if (url && /^https?:\/\//i.test(url)) {
      window.open(url, "_blank", "noopener,noreferrer");
    } else if (event.id && !external) {
      navigate(`/events/local/${event.id}`);
    }
  };

  const handleAction = (action) => {
    const target = action?.path || action?.url || action?.href;
    if (!target) return;
    if (action.external || /^https?:\/\//i.test(target)) {
      window.open(target, "_blank", "noopener,noreferrer");
    } else navigate(target);
  };

  const sendMessage = async (rawText = input) => {
    const message = rawText.trim();
    if (!message || sending) return;
    lastUserPrompt.current = message;
    setError("");
    setInput("");
    const priorMessages = messages;
    setMessages((current) => [...current, { role: "user", content: message }]);
    setSending(true);

    try {
      const user = auth.currentUser;
      if (!user) throw new Error("Your LocalLens session has expired. Please sign in again.");
      const token = await user.getIdToken();
      const history = priorMessages.slice(-12).map(({ role, content }) => ({ role, content }));
      const response = await fetch(`${API_BASE}/api/ai-guide/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message, history }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success === false) {
        throw new Error(data.message || `AI Guide request failed (${response.status}).`);
      }
      const reply = data.reply || data.response || data.message || "I couldn't generate a response. Please try again.";
      setMessages((current) => [...current, { ...data, role: "assistant", content: reply }]);
    } catch (err) {
      const messageText = err.message || "Something went wrong. Please try again.";
      setError(messageText);
      setMessages((current) => [...current, {
        role: "assistant",
        content: "I couldn't reach the AI Guide just now. Please check your connection and try again.",
        error: messageText,
      }]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const regenerate = () => {
    if (!lastUserPrompt.current || sending) return;
    setMessages((current) => {
      const trimmed = [...current];
      if (trimmed.at(-1)?.role === "assistant") trimmed.pop();
      if (trimmed.at(-1)?.role === "user") trimmed.pop();
      return trimmed;
    });
    sendMessage(lastUserPrompt.current);
  };

  const copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); } catch (err) { console.error("Copy failed", err); }
  };

  const resetChat = () => {
    setMessages([]);
    setError("");
    setInput("");
    lastUserPrompt.current = "";
  };

  return (
    <div className="ag-app">
      <DashboardNavigation />
      <main className="ag-page">
        <section className="ag-shell">
          <header className="ag-header">
            <div className="ag-heading">
              <div className="ag-heading-icon"><Sparkles size={21} /></div>
              <div>
                <div className="ag-eyebrow">YOUR LOCAL DISCOVERY ASSISTANT</div>
                <h1>AI Guide</h1>
                <p>Explore LocalLens, discover events and find your next opportunity.</p>
              </div>
            </div>
            <button className="ag-reset-button" onClick={resetChat} type="button" title="Start a new chat">
              <RotateCcw size={16} /><span>New chat</span>
            </button>
          </header>

          <div className="ag-chat-panel">
            <div className="ag-messages" ref={scrollRef}>
              {messages.length === 0 ? (
                <div className="ag-welcome">
                  <div className="ag-welcome-orb"><Bot size={32} /></div>
                  <span className="ag-welcome-kicker">HELLO, EXPLORER</span>
                  <h2>Where do you want to go next?</h2>
                  <p>Ask me about events around you, LocalLens features, hosting an event or finding teammates.</p>
                  <div className="ag-suggestions">
                    {SUGGESTIONS.map(({ icon: Icon, title, prompt }) => (
                      <button className="ag-suggestion" key={title} onClick={() => sendMessage(prompt)} type="button">
                        <span className="ag-suggestion-icon"><Icon size={17} /></span>
                        <span>{title}</span><ArrowRight size={15} className="ag-suggestion-arrow" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="ag-thread">
                  {messages.map((item, index) => (
                    <Message key={`${item.role}-${index}`} item={item}
                      onAction={handleAction} onOpenEvent={openEvent} onCopy={copyText}
                      onRegenerate={regenerate}
                      isLastAssistant={item.role === "assistant" && !messages.slice(index + 1).some((m) => m.role === "assistant")} />
                  ))}
                  {sending && <div className="ag-message-row assistant">
                    <div className="ag-avatar"><Sparkles size={17} /></div>
                    <div className="ag-typing"><span /><span /><span /><em>LocalLens AI is thinking</em></div>
                  </div>}
                </div>
              )}
            </div>

            {error && <div className="ag-inline-error" role="status">{error}</div>}
            <form className="ag-composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
              <textarea ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Message LocalLens AI..." rows={1} aria-label="Message AI Guide" disabled={sending} />
              <button className="ag-send-button" type="submit" disabled={!input.trim() || sending} aria-label="Send message">
                {sending ? <LoaderCircle size={19} className="ag-spin" /> : <ArrowUp size={20} />}
              </button>
            </form>
            <div className="ag-disclaimer"><MessageCircle size={12} /> AI can make mistakes. Verify event details before making plans.</div>
          </div>
        </section>
      </main>
    </div>
  );
}
