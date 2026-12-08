import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import {
  ArrowUpRight,
  MapPin,
  Sparkles,
  Music2,
  Code2,
  Palette,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import "./FinalCTA.css";

/* ---------------------------------------------------------------- */
/* DATA                                                             */
/* ---------------------------------------------------------------- */

/* skyline: x / w in %, h in px, ant = rooftop beacon */
const buildings = [
  { x: 0, w: 6, h: 90 },
  { x: 5, w: 5, h: 140 },
  { x: 9.5, w: 6.5, h: 110 },
  { x: 15.5, w: 4.5, h: 170, ant: true },
  { x: 19.5, w: 7, h: 120 },
  { x: 26, w: 5, h: 150 },
  { x: 30.5, w: 8, h: 100 },
  { x: 38, w: 5.5, h: 185, ant: true },
  { x: 43, w: 6, h: 130 },
  { x: 48.5, w: 7, h: 160 },
  { x: 55, w: 5, h: 105 },
  { x: 59.5, w: 6.5, h: 175, ant: true },
  { x: 66, w: 5.5, h: 125 },
  { x: 71, w: 7, h: 150 },
  { x: 78, w: 5, h: 190, ant: true },
  { x: 82.5, w: 6, h: 115 },
  { x: 88, w: 6, h: 145 },
  { x: 94, w: 6, h: 100 },
].map((b, n) => ({ ...b, n, ox: n % 3, oy: n % 2 }));

/* occasional celebration above the skyline */
const bursts = [
  { x: "13%", y: "24%", d: "0s" },
  { x: "52%", y: "10%", d: "2.6s" },
  { x: "90%", y: "28%", d: "5.1s" },
];
const spokes = Array.from({ length: 14 }, (_, k) => k);

/* deterministic stars, so SSR and client markup always match */
const stars = Array.from({ length: 26 }, (_, k) => ({
  k,
  x: (k * 37 + 11) % 100,
  y: (k * 53 + 7) % 58,
  big: k % 5 === 0,
  d: ((k * 0.47) % 5).toFixed(2),
}));

/* what's happening around you — pins sit on the radar, matched by index */
const feed = [
  {
    icon: Music2,
    title: "Live music tonight",
    meta: "Happening now",
    pin: { x: 11, y: 30 },
  },
  {
    icon: Code2,
    title: "Hack night is open",
    meta: "Registrations open",
    pin: { x: 90, y: 40 },
  },
  {
    icon: Palette,
    title: "Art walk this weekend",
    meta: "This weekend",
    pin: { x: 9, y: 66 },
  },
  {
    icon: Users,
    title: "Community meetup",
    meta: "Starting soon",
    pin: { x: 85, y: 78 },
  },
];

const tagline = ["Discover more", "Experience more", "Live more"];

const CYCLE_MS = 2800;

/* ---------------------------------------------------------------- */
/* COMPONENT                                                        */
/* ---------------------------------------------------------------- */

const FinalCTA = () => {
  const ref = useRef(null);
  const live = useInView(ref, { amount: 0.1 }); /* animate only while visible */
  const lit = useInView(ref, { amount: 0.3, once: true }); /* city wakes once */
  const [active, setActive] = useState(0);

  /* the radar "finds" each event in turn: card and pin light up together */
  useEffect(() => {
    if (!live) return undefined;
    const id = setInterval(
      () => setActive((a) => (a + 1) % feed.length),
      CYCLE_MS
    );
    return () => clearInterval(id);
  }, [live]);

  return (
    <section
      ref={ref}
      className={`final-cta-section${live ? " is-live" : ""}${lit ? " is-lit" : ""}`}
    >
      {/* SKY */}
      <div className="fc-sky" aria-hidden="true">
        <div className="fc-grid" />
        <div className="fc-glow fc-glow-one" />
        <div className="fc-glow fc-glow-two" />
        <div className="fc-horizon" />

        {stars.map((s) => (
          <span
            key={s.k}
            className={`fc-star${s.big ? " is-big" : ""}`}
            style={{ left: `${s.x}%`, top: `${s.y}%`, "--d": `${s.d}s` }}
          />
        ))}

        {bursts.map((b) => (
          <div
            key={b.x}
            className="fc-burst"
            style={{ left: b.x, top: b.y, "--d": b.d }}
          >
            <span className="fc-flash" />
            {spokes.map((k) => (
              <span
                key={k}
                className="fc-spoke"
                style={{
                  "--a": `${k * (360 / spokes.length)}deg`,
                  "--c": k % 2 ? "#f8f2e9" : "#e5a15d",
                }}
              >
                <i />
              </span>
            ))}
          </div>
        ))}
      </div>

      <div className="fc-inner">
        <div className="final-cta-container">
          {/* COPY */}
          <motion.div
            className="final-cta-content"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <div className="fc-eyebrow">
              <Sparkles size={15} />
              Your next experience starts here
            </div>

            <h2>
              <span className="fc-dim">
                Don&apos;t just live
                <br />
                in your city.
              </span>
              <br />
              <span className="fc-ignite">Experience it.</span>
            </h2>

            <p>
              Somewhere around you, something amazing is happening. Discover
              the events, people and experiences waiting to become part of
              your story.
            </p>

            <div className="fc-actions">
              <Link to="/events" className="fc-primary">
                Explore Events
                <ArrowUpRight size={19} />
              </Link>

              <Link to="/signup" className="fc-secondary">
                Join LocalLens
                <ArrowUpRight size={18} />
              </Link>
            </div>

            <div className="fc-reach">
              <span className="fc-reach-pin">
                <MapPin size={15} />
              </span>
              <span>Starting with Bengaluru.</span>
              <span className="fc-trail" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
              <span>Growing everywhere.</span>
            </div>
          </motion.div>

          {/* VISUAL — a radar that finds what's happening around you */}
          <motion.div
            className="fc-visual"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, delay: 0.15 }}
          >
            <div className="fc-radar" aria-hidden="true">
              <span className="fc-sweep" />
              <span className="fc-radar-core" />
              {feed.map((f, i) => (
                <span
                  key={f.title}
                  className={`fc-pin${i === active ? " is-active" : ""}`}
                  style={{ left: `${f.pin.x}%`, top: `${f.pin.y}%` }}
                />
              ))}
            </div>

            <div className="fc-feed-head">
              <span className="fc-live-dot" />
              Around you right now
            </div>

            <div className="fc-feed">
              {feed.map(({ icon: Icon, title, meta }, i) => (
                <div
                  className={`fc-card${i === active ? " is-active" : ""}`}
                  key={title}
                  style={{ "--i": i }}
                >
                  <span className="fc-card-icon">
                    <Icon size={20} />
                  </span>
                  <div className="fc-card-text">
                    <strong>{title}</strong>
                    <span>{meta}</span>
                  </div>
                  <ArrowUpRight size={17} className="fc-card-arrow" />
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* THE CITY THAT WAKES UP */}
      <div className="fc-city" aria-hidden="true">
        <div className="fc-skyline">
          {buildings.map((b) => (
            <div
              key={b.n}
              className="fc-b"
              style={{
                left: `${b.x}%`,
                width: `${b.w}%`,
                "--h": b.h,
                "--n": b.n,
                "--ox": b.ox,
                "--oy": b.oy,
              }}
            >
              {b.ant && <i className="fc-ant" />}
            </div>
          ))}
        </div>
      </div>

      <div className="fc-street">
        {tagline.map((word, i) => (
          <span className="fc-street-item" key={word}>
            {i > 0 && <i className="fc-sep" />}
            <span className="fc-word" style={{ "--i": i }}>
              {word}
            </span>
          </span>
        ))}
      </div>
    </section>
  );
};

export default FinalCTA;