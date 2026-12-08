import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, updateProfile } from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import "./OnboardingIntro.css";

/* Timeline (seconds). Six scenes of ~3.8s, finale button at 22s, auto-continue at 25.5s */
const T = [0, 3.8, 7.6, 11.4, 15.2, 19];
const BTN_MS = 22000, END_MS = 25500;

const FLIES = Array.from({ length: 26 }, (_, i) => ({
  x: (i * 37) % 100 + "%", y: 35 + ((i * 53) % 65) + "%", s: 2 + (i % 4) + "px",
  dur: 6 + ((i * 7) % 6) + "s", dl: ((i * 0.45) % 5).toFixed(2) + "s", dx: (i % 2 ? 1 : -1) * (20 + (i % 5) * 10) + "px",
}));
const STARS = Array.from({ length: 16 }, (_, i) => ({ x: (i * 41) % 100, y: (i * 29) % 70, d: (i % 5) * 0.4 }));
const LINES = [92, 70, 84, 55, 96, 63, 78, 88, 48, 74, 90, 60, 82, 52];
const ROWS = [
  ["SAT · 10:00", "Pottery workshop", "Koramangala"],
  ["SAT · 18:00", "Street food festival", "Cubbon Park"],
  ["SUN · 09:00", "Lake clean-up drive", "Ulsoor"],
];
const STATIONS = [
  { x: 40, y: 150, n: "Cubbon Park", k: "Food fest", f: 0 },
  { x: 200, y: 150, n: "Indiranagar", k: "Hackathon", f: 0.21 },
  { x: 360, y: 70, n: "Koramangala", k: "Workshop", f: 0.47 },
  { x: 520, y: 70, n: "Malleswaram", k: "Culture", f: 0.69 },
  { x: 720, y: 150, n: "Whitefield", k: "Meetup", f: 1 },
];
const TOASTS = [
  ["Lalbagh Flower Show", "2.1 km · starts tomorrow"],
  ["Indie music night", "3.4 km · tonight 7 PM"],
  ["Startup demo day", "5 km · Sat 10 AM"],
];

const PinIcon = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 48 60" fill="none">
    <path className="ob-pin-body" d="M24 3C12.4 3 4 11.6 4 22.4 4 37 24 57 24 57s20-20 20-34.6C44 11.6 35.6 3 24 3z" />
    <circle className="ob-pin-eye" cx="24" cy="22" r="8" />
  </svg>
);

function timeOfDay() {
  const h = new Date().getHours() + new Date().getMinutes() / 60;
  const night = h < 5.5 || h >= 19.5;
  const hi = h < 5.5 ? "Burning the midnight oil" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 19.5 ? "Good evening" : "Good night";
  const p = Math.min(1, Math.max(0, (h - 6) / 13.5));
  return { night, hi, angle: night ? 0 : -78 + p * 156 };
}

function weekend() {
  const d = new Date();
  const toFri = (5 - d.getDay() + 7) % 7;
  return [0, 1, 2].map((o) => {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + toFri + o);
    return {
      d: x.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase(),
      n: x.getDate(),
      m: x.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
    };
  });
}

export default function OnboardingIntro({ onComplete, replay = false }) {
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [phase, setPhase] = useState("loading"); // loading | nouser | ask | play
  const [name, setName] = useState("");
  const [saved, setSaved] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [btn, setBtn] = useState(false);
  const userRef = useRef(null);
  const existed = useRef(false);
  const done = useRef(false);
  const tod = useMemo(timeOfDay, []);
  const days = useMemo(weekend, []);
  const first = useMemo(() => { const f = saved.split(" ")[0] || ""; return f ? f[0].toUpperCase() + f.slice(1) : ""; }, [saved]);

  const finish = useCallback(async (nm) => {
    if (done.current || !userRef.current) return;
    done.current = true;
    try { await setDoc(doc(db, "users", userRef.current.uid), { onboarded: true, onboardedAt: serverTimestamp() }, { merge: true }); }
    catch (e) { console.warn("Could not mark onboarding complete", e); }
    onComplete?.({ uid: userRef.current.uid, name: nm });
  }, [onComplete]);

  /* Load the signed-in user + any saved profile */
  useEffect(() => {
    const un = onAuthStateChanged(auth, async (u) => {
      if (!u) return setPhase("nouser");
      userRef.current = u;
      try {
        const snap = await getDoc(doc(db, "users", u.uid));
        const d = snap.exists() ? snap.data() : null;
        existed.current = !!d;
        if (d?.name) {
          if (d.onboarded && !replay) { done.current = true; return onComplete?.({ uid: u.uid, name: d.name, already: true }); }
          setName(d.name); setSaved(d.name);
          return reduce ? finish(d.name) : setPhase("play");
        }
      } catch (e) { console.warn("Profile read failed", e); }
      setName(u.displayName || "");
      setPhase("ask");
    });
    return un;
  }, []); // eslint-disable-line

  /* Film timers */
  useEffect(() => {
    if (phase !== "play") return;
    const a = setTimeout(() => setBtn(true), BTN_MS);
    const b = setTimeout(() => finish(saved), END_MS);
    const key = (e) => { if (e.key === "Escape") finish(saved); };
    window.addEventListener("keydown", key);
    return () => { clearTimeout(a); clearTimeout(b); window.removeEventListener("keydown", key); };
  }, [phase, saved, finish]);

  const confirm = async (e) => {
    e.preventDefault();
    const clean = name.replace(/\s+/g, " ").trim();
    if (clean.length < 2) return setErr("Please enter at least 2 characters.");
    if (clean.length > 40) return setErr("Keep it under 40 characters.");
    setErr(""); setBusy(true);
    const u = userRef.current;
    try {
      const payload = { uid: u.uid, name: clean, email: u.email || null, updatedAt: serverTimestamp() };
      if (!existed.current) { payload.createdAt = serverTimestamp(); payload.onboarded = false; }
      await setDoc(doc(db, "users", u.uid), payload, { merge: true });
      try { await updateProfile(u, { displayName: clean }); } catch { /* non-fatal */ }
      existed.current = true;
      setSaved(clean);
      if (reduce) await finish(clean); else setPhase("play");
    } catch (error) {
      console.error(error);
      setErr("Couldn’t save your name. Check your connection and Firestore rules, then try again.");
    }
    setBusy(false);
  };

  /* ---------- render ---------- */
  if (phase === "loading") return <div className="ob-root"><span className="ob-loader" /></div>;
  if (phase === "nouser") return <div className="ob-root ob-center"><p className="ob-sub">Please sign in to continue.</p></div>;

  const len = [...name.trim()].length;
  const fs = len <= 9 ? 4.4 : len <= 14 ? 3.3 : len <= 22 ? 2.5 : 1.9;

  return (
    <div className="ob-root">
      <div className="ob-bg">
        <span className="ob-aurora" />
        {FLIES.map((f, i) => (
          <i key={i} className="ob-fly" style={{ "--x": f.x, "--y": f.y, "--s": f.s, "--dur": f.dur, "--dl": f.dl, "--dx": f.dx }} />
        ))}
      </div>

      {phase === "ask" && (
        <main className="ob-ask">
          <div className="ob-swing">
            <i className="ob-strap l" /><i className="ob-strap r" />
            <div className="ob-tag">
              <span className="ob-hole" />
              <div className="ob-tag-top"><small>HELLO</small><em>my name is</em></div>
              <div className="ob-tag-name" style={{ "--fs": fs + "rem" }}>
                {name.trim()
                  ? [...name.trim()].map((c, i) => <span key={i + c} className="ob-ch">{c === " " ? "\u00a0" : c}</span>)
                  : <span className="ob-ph">your name</span>}
              </div>
              <div className="ob-tag-foot"><PinIcon className="ob-mini-pin" /> LocalLens</div>
            </div>
          </div>

          <form className="ob-form" onSubmit={confirm}>
            <p className="ob-kicker">One last thing</p>
            <h1 className="ob-ask-title">Please enter your name</h1>
            <p className="ob-sub">We’ll use it to make LocalLens feel like yours.</p>
            <label className="ob-input">
              <input autoFocus value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Type your name" autoComplete="given-name" aria-label="Your name" />
            </label>
            {err && <p className="ob-err" role="alert">{err}</p>}
            <button className="ob-btn" disabled={busy}>
              <span className="ob-shine" />{busy ? <i className="ob-spin" /> : "Continue"}
            </button>
          </form>
        </main>
      )}

      {phase === "play" && (
        <div className="ob-film" aria-label="Welcome to LocalLens">
          <div className="ob-prog">
            {T.map((t, i) => <i key={i} style={{ "--t": t + "s" }} />)}
          </div>
          <button className="ob-skip" onClick={() => finish(saved)}>Skip</button>

          {/* 1 · Welcome + time of day */}
          <section className="ob-scene" style={{ "--t": T[0] + "s", "--a": tod.angle + "deg" }}>
            <div className="ob-sky">
              {tod.night && STARS.map((s, i) => <b key={i} className="ob-star" style={{ left: s.x + "%", top: s.y + "%", "--d": s.d + "s" }} />)}
              <span className="ob-horizon" />
              <div className="ob-arm"><span className={tod.night ? "ob-moon" : "ob-sun"} /></div>
            </div>
            <p className="ob-eyebrow">{tod.hi}</p>
            <h1 className="ob-h">
              <span className="ob-w" style={{ "--w": 0 }}>Namaskara,</span>{" "}
              <span className="ob-name">{[...first + "."].map((c, i) => <span key={i} className="ob-l" style={{ "--i": i }}>{c}</span>)}</span>
            </h1>
            <p className="ob-sub">Welcome to LocalLens. Let us show you around.</p>
          </section>

          {/* 2 · Weekend calendar */}
          <section className="ob-scene" style={{ "--t": T[1] + "s" }}>
            <div className="ob-row2">
              <div className="ob-cal">
                {days.map((d, i) => (
                  <div key={d.d} className={`ob-page ${i < 2 ? "flip" : ""}`} style={{ "--z": 3 - i, "--f": 0.9 + i * 0.7 + "s" }}>
                    <header>{d.m}</header><b>{d.n}</b><span>{d.d}</span>
                  </div>
                ))}
              </div>
              <div className="ob-rows">
                {ROWS.map(([w, t, p], i) => (
                  <div key={t} className="ob-evt" style={{ "--i": i }}>
                    <small>{w}</small><strong>{t}</strong><em>{p}</em>
                  </div>
                ))}
              </div>
            </div>
            <h2 className="ob-h2">{first}, your weekend just got a plan.</h2>
            <p className="ob-sub">Festivals, hackathons and workshops, lined up by date.</p>
          </section>

          {/* 3 · Metro line */}
          <section className="ob-scene" style={{ "--t": T[2] + "s" }}>
            <svg className="ob-metro" viewBox="0 0 760 210">
              <path className="ob-track" d="M40 150 L200 150 L280 70 L520 70 L600 150 L720 150" pathLength="746" />
              {STATIONS.map((s, i) => (
                <g key={s.n} style={{ "--d": (0.9 + 2.6 * s.f).toFixed(2) + "s" }}>
                  <circle className="ob-ping" cx={s.x} cy={s.y} r="12" />
                  <circle className="ob-station" cx={s.x} cy={s.y} r="10" />
                  <text className="ob-st-n" x={s.x} y={s.y + (s.y > 100 ? 40 : -34)} textAnchor="middle">{s.n}</text>
                  <text className="ob-st-k" x={s.x} y={s.y + (s.y > 100 ? 58 : -16)} textAnchor="middle">{s.k}</text>
                </g>
              ))}
              <g className="ob-train" opacity="0">
                <set attributeName="opacity" to="1" begin={T[2] + 0.9 + "s"} fill="freeze" />
                <rect x="-20" y="-11" width="40" height="22" rx="9" fill="#f8f2e9" />
                <rect x="-12" y="-6" width="9" height="8" rx="2" fill="#c47b36" /><rect x="2" y="-6" width="9" height="8" rx="2" fill="#c47b36" />
                <animateMotion dur="2.6s" begin={T[2] + 0.9 + "s"} fill="freeze" rotate="auto" path="M40 150 L200 150 L280 70 L520 70 L600 150 L720 150" calcMode="linear" />
              </g>
            </svg>
            <h2 className="ob-h2">Your city, line by line.</h2>
            <p className="ob-sub">Discover what’s on near you, mapped across Bengaluru.</p>
          </section>

          {/* 4 · TL;DR */}
          <section className="ob-scene" style={{ "--t": T[3] + "s" }}>
            <div className="ob-poster">
              <div className="ob-lines">
                {LINES.map((w, i) => <i key={i} style={{ "--w": w + "%", "--i": i }} />)}
              </div>
              <b className="ob-beam" />
              <div className="ob-pills">
                <span style={{ "--k": 0 }}><em>When</em> Sat, 6 PM</span>
                <span style={{ "--k": 1 }}><em>Where</em> Cubbon Park</span>
                <span style={{ "--k": 2 }}><em>Entry</em> Free</span>
              </div>
              <span className="ob-stamp">TL;DR</span>
            </div>
            <h2 className="ob-h2">Long details? We read them for you.</h2>
            <p className="ob-sub">AI summaries pull out what matters, {first}.</p>
          </section>

          {/* 5 · Community */}
          <section className="ob-scene" style={{ "--t": T[4] + "s" }}>
            <div className="ob-feed">
              {TOASTS.map(([a, b], i) => (
                <div key={a} className="ob-toast" style={{ "--i": i }}><i /><div><strong>{a}</strong><small>{b}</small></div></div>
              ))}
              <button type="button" tabIndex={-1} className="ob-add"><span>+</span> Add your event</button>
              <div className="ob-toast ob-live"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg><div><strong>Your event is live</strong><small>Verified by LocalLens admins</small></div></div>
            </div>
            <h2 className="ob-h2">Built by people like you.</h2>
            <p className="ob-sub">Share events. Admins verify them. The whole city wins.</p>
          </section>

          {/* 6 · Finale */}
          <section className="ob-scene ob-final" style={{ "--t": T[5] + "s" }}>
            <span className="ob-shock" />
            <div className="ob-burst">
              {Array.from({ length: 28 }).map((_, i) => (
                <u key={i} style={{ "--a": i * (360 / 28) + "deg", "--dist": 120 + (i % 4) * 46 + "px" }} />
              ))}
            </div>
            <PinIcon className="ob-logo-pin" />
            <h1 className="ob-h">Ready, <span className="ob-name">{first}?</span></h1>
            <p className="ob-sub">Bengaluru has been waiting for you.</p>
            <button className={`ob-btn ob-enter ${btn ? "on" : ""}`} onClick={() => finish(saved)} disabled={!btn}>
              <span className="ob-shine" />Enter LocalLens
            </button>
          </section>
        </div>
      )}
    </div>
  );
}