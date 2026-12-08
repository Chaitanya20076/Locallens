import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import {
  MessageCircle,
  Share2,
  Globe,
  Newspaper,
  CalendarDays,
  CalendarX,
  Search,
  ArrowUpRight,
  Sparkles,
  Radio,
  MapPin,
  Clock,
  Compass,
} from "lucide-react";
import "./WhyWeBuilt.css";

/* ---------------------------------------------------------------- */
/* DATA                                                             */
/* ---------------------------------------------------------------- */

/* quiet signals pinging in the background: things happening that nobody notices */
const signals = [
  { x: 8, y: 14, d: 0 },
  { x: 90, y: 9, d: 1.4 },
  { x: 76, y: 38, d: 2.6 },
  { x: 14, y: 46, d: 0.8 },
  { x: 93, y: 62, d: 3.4 },
  { x: 5, y: 78, d: 2 },
  { x: 62, y: 86, d: 1.1 },
  { x: 34, y: 93, d: 3 },
];

/* the particles that gather into one place in the statement */
const particles = [
  { x: -92, y: -66, c: "#e5a15d" },
  { x: 88, y: -78, c: "#f8f2e9" },
  { x: -100, y: 22, c: "#f8f2e9" },
  { x: 96, y: 38, c: "#e5a15d" },
  { x: -58, y: 84, c: "#e5a15d" },
  { x: 72, y: 88, c: "#f8f2e9" },
  { x: 4, y: -100, c: "#f8f2e9" },
  { x: -34, y: -44, c: "#e5a15d" },
  { x: 40, y: 54, c: "#f8f2e9" },
];

/* ---------------------------------------------------------------- */
/* MINI ILLUSTRATIONS (one per problem)                             */
/* ---------------------------------------------------------------- */

/* 1 — information drifting apart across different places */
const ArtScattered = () => (
  <div className="wb-art wb-art-scatter" aria-hidden="true">
    <span className="wb-chip wb-chip-1">
      <MessageCircle size={13} />
      Group chat
    </span>
    <span className="wb-chip wb-chip-2">
      <Share2 size={13} />
      Social post
    </span>
    <span className="wb-chip wb-chip-3">
      <Globe size={13} />
      Website
    </span>
    <span className="wb-chip wb-chip-4">
      <Newspaper size={13} />
      Poster
    </span>
  </div>
);

/* 2 — an event slides past "now" and is gone */
const ArtMissed = () => (
  <div className="wb-art wb-art-missed" aria-hidden="true">
    <span className="wb-now">Now</span>
    <span className="wb-now-line" />
    <span className="wb-track" />
    <span className="wb-ticks">
      <i />
      <i />
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
    <span className="wb-ticket">
      <CalendarDays size={13} />
      Local fest
    </span>
    <span className="wb-stamp">
      <CalendarX size={12} />
      Missed
    </span>
  </div>
);

/* 3 — searching, and getting half an answer */
const ArtDetails = () => (
  <div className="wb-art wb-art-details" aria-hidden="true">
    <div className="wb-search">
      <Search size={14} />
      <span className="wb-type">Fest date and venue</span>
    </div>

    <div className="wb-results">
      <div className="wb-row" style={{ "--r": 0 }}>
        <span>Date</span>
        <b className="wb-found" />
      </div>
      <div className="wb-row" style={{ "--r": 1 }}>
        <span>Venue</span>
        <b className="wb-unknown">?</b>
      </div>
      <div className="wb-row" style={{ "--r": 2 }}>
        <span>Register</span>
        <b className="wb-unknown">?</b>
      </div>
    </div>
  </div>
);

const problems = [
  {
    icon: Radio,
    art: ArtScattered,
    title: "Information is everywhere.",
    description:
      "Event announcements are scattered across social media, WhatsApp groups, websites and community pages. Finding everything in one place is difficult.",
    tag: "Scattered information",
  },
  {
    icon: CalendarX,
    art: ArtMissed,
    title: "Amazing moments get missed.",
    description:
      "From local festivals to college competitions, interesting experiences often pass by simply because people never hear about them in time.",
    tag: "Missed experiences",
  },
  {
    icon: Search,
    art: ArtDetails,
    title: "Finding the right details takes effort.",
    description:
      "Dates, venues, registration links and event information can be incomplete or spread across multiple sources.",
    tag: "Difficult discovery",
  },
];

/* ---------------------------------------------------------------- */
/* COMPONENT                                                        */
/* ---------------------------------------------------------------- */

const WhyWeBuilt = () => {
  const ref = useRef(null);
  const headRef = useRef(null);
  const live = useInView(ref, { amount: 0.05 }); /* loops run only while visible */
  const focus = useInView(headRef, { amount: 0.6, once: true });

  return (
    <section
      ref={ref}
      className={`why-built-section${live ? " is-live" : ""}`}
      id="our-story"
    >
      {/* BACKGROUND */}
      <div className="why-built-grid" aria-hidden="true" />
      <div className="why-built-glow" aria-hidden="true" />
      <div className="wb-signals" aria-hidden="true">
        {signals.map((s) => (
          <span
            key={`${s.x}-${s.y}`}
            className="wb-signal"
            style={{ left: `${s.x}%`, top: `${s.y}%`, "--d": `${s.d}s` }}
          />
        ))}
      </div>

      <div className="why-built-container">
        {/* SECTION INTRO */}
        <motion.div
          className="why-built-heading"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7 }}
        >
          <div className="why-built-eyebrow">
            <span className="why-built-eyebrow-icon">
              <Sparkles size={14} />
            </span>
            The reason we started
          </div>

          <h2 ref={headRef} className={focus ? "is-focus" : ""}>
            Great things are happening.
            <br />
            {/* out of focus, then it sharpens: the thing you were missing comes into view */}
            <span className="wb-blur">So why are we missing them?</span>
          </h2>

          <p>
            Somewhere around us, there&apos;s an event worth attending, a
            festival worth experiencing or an opportunity worth exploring. But
            discovering it shouldn&apos;t feel like a treasure hunt.
          </p>
        </motion.div>

        {/* PROBLEM CARDS */}
        <div className="why-built-cards">
          {problems.map((problem, index) => {
            const Icon = problem.icon;
            const Art = problem.art;

            return (
              <motion.div
                key={problem.tag}
                className="wb-card-wrap"
                initial={{ opacity: 0, y: 35 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.65, delay: index * 0.13 }}
              >
                <article className="why-built-card">
                  <Art />

                  <div className="why-card-head">
                    <div className="why-card-icon">
                      <Icon size={21} />
                    </div>
                    <span className="why-card-tag">{problem.tag}</span>
                  </div>

                  <div className="why-card-content">
                    <h3>{problem.title}</h3>
                    <p>{problem.description}</p>
                  </div>

                  <div className="why-card-bottom">
                    <span>The challenge</span>
                    <ArrowUpRight size={18} />
                  </div>
                </article>
              </motion.div>
            );
          })}
        </div>

        {/* STORY STATEMENT */}
        <motion.div
          className="why-built-statement"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7 }}
        >
          <div className="why-statement-decoration">
            <div className="why-statement-icon">
              <MapPin size={25} />
            </div>
            <div className="why-statement-line" />
          </div>

          <div className="why-statement-content">
            <span>That&apos;s where it started</span>

            <h3>
              We didn&apos;t want people to miss out on
              <span> the world happening around them.</span>
            </h3>

            <p>
              We imagined a single place where people could discover what&apos;s
              happening nearby, explore new experiences and stay connected with
              their local communities. That idea became LocalLens.
            </p>
          </div>

          {/* scattered pieces gather into one place */}
          <div className="wb-converge" aria-hidden="true">
            <span className="wb-converge-orbit" />
            <span className="wb-ring" />
            <span className="wb-ring wb-ring-2" />
            {particles.map((p, k) => (
              <span
                key={k}
                className="wb-p"
                style={{
                  "--x": `${p.x}px`,
                  "--y": `${p.y}px`,
                  "--c": p.c,
                  "--k": k,
                }}
              />
            ))}
            <span className="wb-core">
              <Compass size={24} />
            </span>
          </div>

          <div className="why-statement-watermark" aria-hidden="true">
            WHY
          </div>
        </motion.div>

        {/* BOTTOM NOTE */}
        <div className="why-built-bottom">
          <div className="why-bottom-icon">
            <Clock size={16} />
          </div>

          <p>
            Because the best experiences shouldn&apos;t be missed just because
            you didn&apos;t know they existed.
          </p>
        </div>
      </div>
    </section>
  );
};

export default WhyWeBuilt;