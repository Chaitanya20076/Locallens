import { useEffect, useRef, useState } from "react";
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail,
} from "firebase/auth";
import { API_BASE_URL } from "../api.js";
import { auth } from "../firebase";
import "./Login.css";

const READY_MS = 18600, INTRO_MS = 19200; // ad length + curtain exit
const SCENES = [["Alive", 0], ["Near you", 3.8], ["Events", 7.6], ["Verified", 11.4], ["LocalLens", 15.2]];
const CHIPS_A = ["Festivals", "Hackathons", "Workshops", "Music nights", "Tech meetups", "Food fests"];
const CHIPS_B = ["Cultural events", "Competitions", "Art walks", "Startup mixers", "Community drives", "Open mics"];
const PINS = [
  { x: 18, y: 62, d: 0.9 }, { x: 34, y: 30, d: 1.2 }, { x: 52, y: 55, d: 1.5 },
  { x: 66, y: 24, d: 1.8 }, { x: 78, y: 66, d: 2.1 }, { x: 88, y: 38, d: 2.4 },
];
const TICKETS = [
  { k: "Festival", t: "Street Food Festival", m: "Sat Â· Cubbon Park" },
  { k: "Hackathon", t: "Build for Bengaluru", m: "48 hrs Â· Indiranagar" },
  { k: "Workshop", t: "Pottery Weekend", m: "Sun Â· Koramangala" },
  { k: "Culture", t: "Classical Music Evening", m: "Fri Â· Malleswaram" },
  { k: "Community", t: "Lake Clean-up Drive", m: "Sun Â· Ulsoor" },
];
const SKY = Array.from({ length: 24 }, (_, i) => 28 + ((i * 37) % 58));
const LOGO = "LocalLens".split("");

const PinIcon = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 48 60" fill="none">
    <path className="pin-body" d="M24 3C12.4 3 4 11.6 4 22.4 4 37 24 57 24 57s20-20 20-34.6C44 11.6 35.6 3 24 3z" />
    <circle className="pin-eye" cx="24" cy="22" r="8" />
  </svg>
);

const Spark = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24"><path d="M12 1l2.6 7.4L22 11l-7.4 2.6L12 21l-2.6-7.4L2 11l7.4-2.6z" /></svg>
);

function Intro({ onSkip }) {
  return (
    <div className="intro" aria-label="LocalLens introduction">
      <div className="intro-bg">
        <span className="blob b1" /><span className="blob b2" /><span className="blob b3" />
        <span className="dotgrid" />
      </div>

      {/* Scene 1: the city wakes up */}
      <section className="scene s1" style={{ "--t": "0s" }}>
        <div className="rings"><i /><i /><i /><i /><b className="core" /></div>
        <h1 className="big">
          {["Your", "city", "is", "alive."].map((w, i) => (
            <span key={w} className="word" style={{ "--w": i }}>{w}</span>
          ))}
        </h1>
        <p className="cap">Something is happening near you, right now.</p>
        <div className="skyline" aria-hidden="true">
          {SKY.map((h, i) => (
            <b key={i} style={{ "--i": i, "--h": h + "%" }}><u /><u /><u /><u /><u /><u /></b>
          ))}
        </div>
      </section>

      {/* Scene 2: radar finds what's near */}
      <section className="scene s2" style={{ "--t": "3.8s" }}>
        <div className="map">
          <span className="radar" />
          <div className="stat"><span className="count" /> events this week</div>
          <svg viewBox="0 0 100 80" className="map-lines">
            {[10, 25, 40, 55, 70].map((y) => <line key={"h" + y} x1="0" x2="100" y1={y} y2={y} />)}
            {[15, 30, 45, 60, 75, 90].map((x) => <line key={"v" + x} y1="0" y2="80" x1={x} x2={x} />)}
            <path className="route" d="M18 50 C 28 20, 40 60, 52 44 S 74 12, 88 30" />
          </svg>
          {PINS.map((p, i) => (
            <span key={i} className="mpin" style={{ left: p.x + "%", top: p.y + "%", "--d": p.d + "s" }}>
              <em /><PinIcon />
            </span>
          ))}
          <span className="you" />
        </div>
        <h2 className="mid">Find whatâ€™s near you.</h2>
        <p className="cap">Location-based picks and interactive maps across Bengaluru.</p>
      </section>

      {/* Scene 3: tickets deal out */}
      <section className="scene s3" style={{ "--t": "7.6s" }}>
        <div className="deck">
          {TICKETS.map((x, i) => (
            <div key={x.k} className="tk" style={{ "--i": i }}>
              <div className="tk-in">
                <span className="tk-kind">{x.k}</span>
                <strong>{x.t}</strong>
                <small>{x.m}</small>
              </div>
            </div>
          ))}
        </div>
        <h2 className="mid">Every kind of experience.</h2>
        <p className="cap">Festivals, hackathons, workshops and culture, all in one place.</p>
      </section>

      {/* Scene 4: AI + verification */}
      <section className="scene s4" style={{ "--t": "11.4s" }}>
        <div className="search">
          <Spark className="sp" />
          <span className="typed">hackathons this weekend near me</span>
          <i className="caret" />
        </div>
        <div className="ai-card">
          <div className="ai-head"><Spark className="sp small" /><span>AI summary</span>
            <span className="verified">
              <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>Verified
            </span>
          </div>
          <span className="line l1" /><span className="line l2" /><span className="line l3" />
        </div>
        <div className="flow">
          <span style={{ "--k": 0 }}>Submitted</span><hr style={{ "--k": 0 }} />
          <span style={{ "--k": 1 }}>Admin review</span><hr style={{ "--k": 1 }} />
          <span style={{ "--k": 2 }}>Live</span>
        </div>
        <h2 className="mid">Smart search. Verified events.</h2>
      </section>

      {/* Scene 5: logo */}
      <section className="scene s5" style={{ "--t": "15.2s" }}>
        <span className="shock" />
        <div className="burst">
          {Array.from({ length: 20 }).map((_, i) => (
            <u key={i} style={{ "--a": i * 18 + "deg", "--dist": 140 + (i % 3) * 50 + "px" }} />
          ))}
        </div>
        <PinIcon className="logo-pin" />
        <h1 className="logo">
          {LOGO.map((c, i) => <span key={i} style={{ "--i": i }}>{c}</span>)}
        </h1>
        <p className="tagline">Discover whatâ€™s happening around you.</p>
        <p className="tagline2">Never miss the experiences your city has to offer.</p>
        <p className="hint"><i />Sign in to start exploring</p>
      </section>

      {SCENES.slice(1).map(([n, t]) => <span key={n} className="sweepline" style={{ "--t": t - 0.15 + "s" }} />)}
      <div className="chapters">
        {SCENES.map(([n, t], i) => (
          <span key={n} style={{ "--t": t + "s" }}><i /><em>0{i + 1} Â· {n}</em></span>
        ))}
      </div>
      <button className="skip" onClick={onSkip}>Skip intro</button>
    </div>
  );
}

/* ---------- LocalLens Backend OTP service (Brevo) ---------- */
const API_URL = API_BASE_URL;

const otpApi = {
  async send(email) {
    const response = await fetch(`${API_URL}/api/otp/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to send OTP.");
    }

    return data;
  },

  async verify(email, password, code) {
    const response = await fetch(`${API_URL}/api/otp/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, otp: code }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "OTP verification failed.");
    }

    return data;
  },
};

const ERR = {
  "auth/invalid-credential": "Email or password is incorrect.",
  "auth/wrong-password": "Email or password is incorrect.",
  "auth/user-not-found": "Email or password is incorrect.",
  "auth/too-many-requests": "Too many attempts. Wait a moment and try again.",
  "auth/popup-closed-by-user": "Google sign-in was closed before finishing.",
  "auth/network-request-failed": "Network problem. Check your connection.",
  "functions/already-exists": "This email already has an account. Sign in instead.",
  "functions/invalid-argument": "That code is not correct. Try again.",
  "functions/deadline-exceeded": "That code has expired. Request a new one.",
  "functions/resource-exhausted": "Too many tries. Wait a little, then request a new code.",
  "functions/not-found": "No code found for this email. Request a new one.",
};
const friendly = (err) =>
  err?.message || ERR[err?.code] || "Something went wrong. Please try again.";

const COPY = {
  login: { kicker: "Welcome back", title: "LOGIN NOW", lead: "Your cityâ€™s best experiences are one sign-in away.", perks: ["Recommendations shaped by your taste", "Save events and get reminders", "Pick up right where you left off"] },
  forgot: { kicker: "No stress", title: "RESET IT", lead: "Enter your email and weâ€™ll send a link to get you back in.", perks: ["The link arrives in a minute", "Check spam if you canâ€™t see it", "Then sign in as usual"] },
  signup: { kicker: "New here?", title: "JOIN THE CITY", lead: "Create your free account and start discovering Bengaluru.", perks: ["Personal picks from day one", "Never miss a festival or hackathon", "Share events with your community"] },
  otp: { kicker: "Check your inbox", title: "ALMOST THERE", lead: "Enter the 6-digit code we emailed you to finish your account.", perks: ["The code expires in 10 minutes", "Check spam if itâ€™s missing", "Wrong email? Go back and edit it"] },
};
const CARD = {
  login: ["Welcome back", "See whatâ€™s happening in Bengaluru today."],
  signup: ["Create your account", "Free forever. Takes under a minute."],
  forgot: ["Forgot password?", "Weâ€™ll email you a secure reset link."],
  otp: ["Verify your email", "Type the 6-digit code we just sent."],
};
const NET = [[30, 150], [95, 80], [165, 125], [235, 45], [270, 150], [150, 30]];
const score = (p) => [p.length >= 8, /[a-z]/.test(p) && /[A-Z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;
const blank = () => Array(6).fill("");

const Title = ({ text }) => (
  <h1 className="now" aria-label={text}>
    {text.split(" ").map((w, wi) => (
      <span className="wd" key={wi} aria-hidden="true">
        {w.split("").map((c, i) => <span key={i} style={{ "--i": wi * 5 + i }}>{c}</span>)}
      </span>
    ))}
  </h1>
);

const Net = () => (
  <div className="net" aria-hidden="true">
    <svg viewBox="0 0 300 180">
      {[[0, 1], [1, 2], [2, 3], [2, 4], [1, 5], [5, 3]].map(([a, b], i) => (
        <line key={i} className="nl" style={{ "--d": 0.4 + i * 0.25 + "s" }} x1={NET[a][0]} y1={NET[a][1]} x2={NET[b][0]} y2={NET[b][1]} />
      ))}
      {NET.map(([x, y], i) => (
        <g key={i} className={i === 2 ? "nd me" : "nd"} style={{ "--d": 0.3 + i * 0.22 + "s" }}>
          <circle className="halo" cx={x} cy={y} r="14" /><circle className="dot" cx={x} cy={y} r="6" />
        </g>
      ))}
    </svg>
    <span className="me-tag">You</span>
  </div>
);

function Field({ label, type = "text", value, onChange, auto, show, onToggle, autoFocus }) {
  return (
    <label className="field">
      <input type={onToggle ? (show ? "text" : "password") : type} required placeholder=" " value={value} onChange={(e) => onChange(e.target.value)} autoComplete={auto} autoFocus={autoFocus} />
      <span>{label}</span>
      {onToggle && <button type="button" className="eye" onClick={onToggle}>{show ? "Hide" : "Show"}</button>}
    </label>
  );
}

function OtpBoxes({ value, onChange, onComplete, disabled, bad }) {
  const refs = useRef([]);
  const fill = (start, str) => {
    const next = [...value];
    [...str].slice(0, 6 - start).forEach((ch, k) => (next[start + k] = ch));
    onChange(next);
    refs.current[Math.min(start + str.length, 5)]?.focus();
    if (next.every(Boolean)) onComplete(next.join(""));
  };
  return (
    <div className={`otp ${bad ? "bad" : ""}`}>
      {value.map((d, i) => (
        <input
          key={i} ref={(el) => (refs.current[i] = el)} value={d} disabled={disabled}
          inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} aria-label={`Digit ${i + 1}`}
          className={d ? "filled" : ""} autoFocus={i === 0}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "");
            if (!v) { const n = [...value]; n[i] = ""; onChange(n); } else fill(i, v);
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !value[i] && i > 0) { const n = [...value]; n[i - 1] = ""; onChange(n); refs.current[i - 1]?.focus(); }
            if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => { e.preventDefault(); fill(0, e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6)); }}
        />
      ))}
    </div>
  );
}

let introPlayed = false; // resets on every page refresh
const seen = (once) => once && introPlayed;
const mark = () => { introPlayed = true; };

export default function Login({ onSuccess, introOnce = false }) {
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [introOn, setIntroOn] = useState(() => !reduce && !seen(introOnce));
  const [ready, setReady] = useState(!introOn);
  const [run, setRun] = useState(0);
  const [view, setView] = useState("login"); // login | signup | forgot | otp
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [otp, setOtp] = useState(blank());
  const [cool, setCool] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute("data-theme") || "light");

  useEffect(() => {
    if (!introOn) { setReady(true); return; }
    const t1 = setTimeout(() => setReady(true), READY_MS);
    const t2 = setTimeout(() => { setIntroOn(false); mark(); }, INTRO_MS);
    const key = (e) => { if (e.key === "Escape" || e.key === "Enter") skip(); };
    window.addEventListener("keydown", key);
    return () => { clearTimeout(t1); clearTimeout(t2); window.removeEventListener("keydown", key); };
  }, [introOn, run]); // eslint-disable-line

  useEffect(() => { document.documentElement.setAttribute("data-theme", theme); }, [theme]);
  useEffect(() => { if (cool <= 0) return; const t = setTimeout(() => setCool(cool - 1), 1000); return () => clearTimeout(t); }, [cool]);

  const skip = () => { setReady(true); setIntroOn(false); mark(); };
  const replay = () => { setReady(false); setRun((r) => r + 1); setIntroOn(true); };
  const go = (v) => { setView(v); setError(""); setInfo(""); setConfirm(""); setOtp(blank()); };
  const mail = () => email.trim().toLowerCase();

  const finish = async () => {
    const cred = await signInWithEmailAndPassword(auth, mail(), password);
    onSuccess?.(cred.user);
  };

  const verify = async (code) => {
    if (code.length < 6) return setError("Enter all 6 digits.");
    setError(""); setBusy(true);
    try { await otpApi.verify(mail(), password, code); await finish(); }
    catch (err) { setError(friendly(err.code)); setOtp(blank()); }
    setBusy(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setInfo("");
    if (view === "otp") return verify(otp.join(""));
    if (view === "signup") {
      if (password.length < 8) return setError("Use at least 8 characters for your password.");
      if (password !== confirm) return setError("Passwords donâ€™t match.");
    }
    setBusy(true);
    try {
      if (view === "login") await finish();
      else if (view === "signup") { await otpApi.send(mail()); setOtp(blank()); setCool(45); setView("otp"); }
      else if (view === "forgot") {
        try { await sendPasswordResetEmail(auth, mail()); } catch (err) { if (err.code !== "auth/user-not-found") throw err; }
        setInfo(`If an account exists for ${mail()}, a reset link is on its way.`);
      }
    } catch (err) { setError(friendly(err)); }
    setBusy(false);
  };

  const resend = async () => {
    setError(""); setInfo(""); setBusy(true);
    try { await otpApi.send(mail()); setOtp(blank()); setCool(45); setInfo("A new code is on its way."); }
    catch (err) { setError(friendly(err)); }
    setBusy(false);
  };

  const google = async () => {
    setError(""); setBusy(true);
    try { const c = await signInWithPopup(auth, new GoogleAuthProvider()); onSuccess?.(c.user); }
    catch (err) { setError(friendly(err)); }
    setBusy(false);
  };

  const grp = view === "login" || view === "forgot" ? "in" : "up";
  const copy = COPY[view];
  const s = score(password);
  const tabbed = view === "login" || view === "signup";
  const label = { login: "Sign in", signup: "Send verification code", forgot: "Send reset link", otp: "Verify & create account" }[view];

  return (
    <div className={`ll-root ${ready ? "ready" : ""}`}>
      {introOn && <Intro key={run} onSkip={skip} />}

      <main className="login">
        <aside className={`left ${grp}`}>
          <span className="orb o1" /><span className="orb o2" />
          {grp === "in" && <div className="orbit"><i /><i /><i /></div>}

          <div className="brand"><PinIcon className="brand-pin" /><span>LocalLens</span></div>

          <div className="left-inner" key={view}>
            <p className="kicker">{copy.kicker}</p>
            <Title text={copy.title} />
            <p className="lead">{copy.lead}</p>
            <ul className="perks">
              {copy.perks.map((p, k) => <li key={p} style={{ "--k": k }}>{p}</li>)}
            </ul>
          </div>

          {grp === "in" ? (
            <div className="ticker" aria-hidden="true">
              <div>{[...CHIPS_A, ...CHIPS_B, ...CHIPS_A, ...CHIPS_B].map((c, i) => <span key={i}>{c}</span>)}</div>
            </div>
          ) : <Net />}
        </aside>

        <section className="right">
          <a className="home-back" href="/" aria-label="Back to LocalLens home">
            <span aria-hidden="true">â†</span>
            Back to home
          </a>

          <button className="theme" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle dark mode">
            <span className="sun" /><span className="moon" />
          </button>

          <form className="card" onSubmit={submit} noValidate={false}>
            {tabbed ? (
              <div className="tabs" role="tablist" data-view={view}>
                <button type="button" role="tab" aria-selected={view === "login"} className={view === "login" ? "on" : ""} onClick={() => go("login")}>Sign in</button>
                <button type="button" role="tab" aria-selected={view === "signup"} className={view === "signup" ? "on" : ""} onClick={() => go("signup")}>Create account</button>
              </div>
            ) : (
              <button type="button" className="back" onClick={() => go(view === "otp" ? "signup" : "login")}>â† {view === "otp" ? "Edit details" : "Back to sign in"}</button>
            )}

            <div className="pane" key={view}>
              <h2 className="card-title">{CARD[view][0]}</h2>
              <p className="card-sub">
                {view === "otp" ? <>Type the 6-digit code sent to <b>{mail()}</b>.</> : CARD[view][1]}
              </p>

              {view !== "otp" && <Field label="Email address" type="email" value={email} onChange={setEmail} auto="email" />}

              {(view === "login" || view === "signup") && (
                <Field label="Password" value={password} onChange={setPassword} auto={view === "login" ? "current-password" : "new-password"} show={showPw} onToggle={() => setShowPw(!showPw)} />
              )}

              {view === "login" && (
                <div className="row"><button type="button" className="linkbtn" onClick={() => go("forgot")}>Forgot password?</button></div>
              )}

              {view === "signup" && (
                <>
                  {password && (
                    <div className="meter">
                      {[0, 1, 2, 3].map((n) => <i key={n} className={n < s ? `on s${s}` : ""} />)}
                      <span>{["Too weak", "Weak", "Okay", "Good", "Strong"][s]}</span>
                    </div>
                  )}
                  <Field label="Confirm password" value={confirm} onChange={setConfirm} auto="new-password" show={showPw} onToggle={() => setShowPw(!showPw)} />
                  {confirm && <p className={`match ${confirm === password ? "good" : ""}`}>{confirm === password ? "Passwords match" : "Passwords donâ€™t match yet"}</p>}
                </>
              )}

              {view === "otp" && (
                <>
                  <OtpBoxes value={otp} onChange={setOtp} onComplete={verify} disabled={busy} bad={!!error} />
                  <div className="row center">
                    {cool > 0 ? <span className="muted">Resend code in {cool}s</span>
                      : <button type="button" className="linkbtn" onClick={resend} disabled={busy}>Resend code</button>}
                  </div>
                </>
              )}

              {error && <p className="err" role="alert">{error}</p>}
              {info && <p className="okmsg" role="status">{info}</p>}

              <button className="primary" disabled={busy}>
                <span className="shine" />
                {busy ? <i className="spin" /> : label}
              </button>

              {tabbed && (
                <>
                  <div className="or"><span>or</span></div>
                  <button type="button" className="ghost" onClick={google} disabled={busy}>
                    <svg viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" /><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 010-9.4l-7.9-6.1a24 24 0 000 21.6l7.9-6.1z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" /></svg>
                    Continue with Google
                  </button>
                </>
              )}
            </div>
          </form>
          <button className="replay" onClick={replay}>â†» Replay intro</button>
        </section>
      </main>
    </div>
  );
}
