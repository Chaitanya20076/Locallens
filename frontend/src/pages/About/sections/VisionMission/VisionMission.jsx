import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import {
  Compass,
  Target,
  Heart,
  Globe,
  Sparkles,
  ArrowUpRight,
  MapPin,
  Lightbulb,
  Music2,
  Trophy,
  Palette,
  GraduationCap,
  Users,
  Megaphone,
  Smile,
} from "lucide-react";
import "./VisionMission.css";

/* ---------------------------------------------------------------- */
/* DATA                                                             */
/* ---------------------------------------------------------------- */

/* the constellation: communities that light up one by one (viewBox 300 x 300, centre 150,150) */
const nodes = [
  { x: 150, y: 24, r: 4.5 },
  { x: 248, y: 66, r: 4.5 },
  { x: 278, y: 152, r: 4.5 },
  { x: 226, y: 248, r: 4.5 },
  { x: 126, y: 276, r: 4.5 },
  { x: 50, y: 225, r: 4.5 },
  { x: 24, y: 140, r: 4.5 },
  { x: 62, y: 56, r: 4.5 },
  /* nearer satellites */
  { x: 222, y: 105, r: 3.2 },
  { x: 92, y: 215, r: 3.2 },
  { x: 88, y: 98, r: 3.2 },
].map((n, k) => ({ ...n, k }));

const OUTER = 8; /* first 8 nodes form the outer ring */
const ringLinks = Array.from({ length: OUTER }, (_, i) => {
  const a = nodes[i];
  const b = nodes[(i + 1) % OUTER];
  return `M${a.x} ${a.y}L${b.x} ${b.y}`;
});

/* spokes that carry a travelling light */
const runners = [
  { k: 0, d: "0s" },
  { k: 3, d: "1.4s" },
  { k: 6, d: "2.9s" },
];

/* deterministic stars for the vision panel */
const stars = Array.from({ length: 16 }, (_, k) => ({
  k,
  x: (k * 41 + 9) % 100,
  y: (k * 59 + 13) % 100,
  d: ((k * 0.53) % 5).toFixed(2),
}));

/* ---------------------------------------------------------------- */
/* MISSION ILLUSTRATIONS                                            */
/* ---------------------------------------------------------------- */

/* 1 — everything lands in one feed */
const feedRows = [
  { icon: Music2, title: "Open mic night", meta: "Tonight" },
  { icon: Trophy, title: "Inter-college hackathon", meta: "Sat" },
  { icon: Palette, title: "Heritage art walk", meta: "Sun" },
];

const ArtFeed = () => (
  <div className="vm-art vm-art-feed" aria-hidden="true">
    <div className="vm-feed">
      {feedRows.map(({ icon: Icon, title, meta }, r) => (
        <div className="vm-feed-row" key={title} style={{ "--r": r }}>
          <span className="vm-feed-icon">
            <Icon size={13} />
          </span>
          <strong>{title}</strong>
          <em>{meta}</em>
        </div>
      ))}
    </div>

    <span className="vm-allin">
      <Sparkles size={12} />
      All in one place
    </span>
  </div>
);

/* 2 — people and groups, connected */
const people = [
  { icon: GraduationCap, label: "Students", x: 10, y: 56 },
  { icon: Users, label: "Clubs", x: 36, y: 26 },
  { icon: Megaphone, label: "Organizers", x: 62, y: 58 },
  { icon: Smile, label: "Locals", x: 88, y: 28 },
];

const ArtConnect = () => (
  <div className="vm-art vm-art-connect" aria-hidden="true">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none">
      <polyline points="10,56 36,26 62,58 88,28" className="vm-link" />
      <line x1="10" y1="56" x2="62" y2="58" className="vm-link vm-link-dash" />
      <line x1="36" y1="26" x2="88" y2="28" className="vm-link vm-link-dash" />
    </svg>

    <span className="vm-pulse vm-pulse-1" />
    <span className="vm-pulse vm-pulse-2" />
    <span className="vm-pulse vm-pulse-3" />

    {people.map(({ icon: Icon, label, x, y }, i) => (
      <div
        className="vm-person"
        key={label}
        style={{ left: `${x}%`, top: `${y}%`, "--i": i }}
      >
        <span className="vm-person-dot">
          <Icon size={16} />
        </span>
        <span className="vm-person-label">{label}</span>
      </div>
    ))}
  </div>
);

const missions = [
  {
    icon: Target,
    art: ArtFeed,
    title: "Make discovery effortless",
    description:
      "Bring event information, local festivals, competitions and experiences together so people can discover what's happening around them without searching across countless platforms.",
    label: "Our approach",
  },
  {
    icon: Heart,
    art: ArtConnect,
    title: "Strengthen local connections",
    description:
      "Create opportunities for students, organizers, clubs and communities to share experiences, spread awareness and connect with the people around them.",
    label: "Our purpose",
  },
];

/* ---------------------------------------------------------------- */
/* COMPONENT                                                        */
/* ---------------------------------------------------------------- */

const VisionMission = () => {
  const ref = useRef(null);
  const headRef = useRef(null);
  const live = useInView(ref, { amount: 0.05 }); /* loops run only while visible */
  const joined = useInView(headRef, { amount: 0.6, once: true });

  return (
    <section
      ref={ref}
      className={`vision-mission-section${live ? " is-live" : ""}`}
    >
      <div className="vision-mission-grid" aria-hidden="true" />
      <div className="vision-mission-glow" aria-hidden="true" />

      <div className="vision-mission-container">
        {/* HEADER */}
        <motion.div
          className="vm-heading"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <div className="vm-eyebrow">
            <span className="vm-eyebrow-icon">
              <Sparkles size={14} />
            </span>
            What drives us forward
          </div>

          <h2 ref={headRef} className={joined ? "is-in" : ""}>
            A vision for better
            <br />
            <span>connected communities.</span>
          </h2>

          {/* three communities joining up */}
          <div className="vm-chain" aria-hidden="true">
            <i />
            <b />
            <i />
            <b />
            <i />
          </div>

          <p>
            We&apos;re building LocalLens with a clear purpose: helping people
            discover more, experience more and feel more connected to the
            places they call home.
          </p>
        </motion.div>

        {/* VISION PANEL */}
        <motion.div
          className="vm-vision-panel"
          initial={{ opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75 }}
        >
          <div className="vm-stars" aria-hidden="true">
            {stars.map((s) => (
              <span
                key={s.k}
                style={{ left: `${s.x}%`, top: `${s.y}%`, "--d": `${s.d}s` }}
              />
            ))}
          </div>

          <div className="vm-vision-decoration">
            <div className="vm-vision-orbit vm-vision-orbit-one" />
            <div className="vm-vision-orbit vm-vision-orbit-two" />

            {/* communities lighting up, one by one */}
            <svg className="vm-net" viewBox="0 0 300 300" aria-hidden="true">
              {ringLinks.map((d) => (
                <path key={d} d={d} className="vm-ring-link" />
              ))}

              {nodes.map((n) => (
                <path
                  key={`s-${n.k}`}
                  d={`M150 150L${n.x} ${n.y}`}
                  pathLength="1"
                  className="vm-spoke"
                  style={{ "--k": n.k }}
                />
              ))}

              {runners.map((r) => (
                <path
                  key={`r-${r.k}`}
                  d={`M150 150L${nodes[r.k].x} ${nodes[r.k].y}`}
                  pathLength="1"
                  className="vm-run"
                  style={{ "--d": r.d }}
                />
              ))}

              {nodes.map((n) => (
                <g key={`n-${n.k}`} style={{ "--k": n.k }}>
                  <circle cx={n.x} cy={n.y} r={n.r} className="vm-node-ring" />
                  <circle cx={n.x} cy={n.y} r={n.r} className="vm-node" />
                </g>
              ))}
            </svg>

            <div className="vm-vision-compass">
              <Compass size={49} />
              <Sparkles size={16} className="vm-vision-sparkle" />
            </div>

            <div className="vm-vision-pin">
              <MapPin size={17} />
            </div>
          </div>

          <div className="vm-vision-content">
            <span className="vm-panel-label">
              <Globe size={14} />
              Our vision
            </span>

            <h3>
              A world where
              <span> no local experience goes undiscovered.</span>
            </h3>

            <p>
              We envision communities where discovering events, exploring
              opportunities and experiencing local culture is simple and
              accessible to everyone.
            </p>

            <div className="vm-vision-signature">
              <span />
              <span>The bigger picture</span>
            </div>
          </div>

          <div className="vm-vision-watermark" aria-hidden="true">
            VISION
          </div>
        </motion.div>

        {/* vision gives direction, mission does the work */}
        <div className="vm-bridge" aria-hidden="true" />

        {/* MISSION INTRO */}
        <div className="vm-mission-intro">
          <div>
            <span>Our mission</span>
            <h3>What we&apos;re here to do.</h3>
          </div>

          <p>
            Our vision gives us direction. Our mission guides the work we do.
          </p>
        </div>

        {/* MISSION CARDS */}
        <div className="vm-mission-cards">
          {missions.map((mission, index) => {
            const Icon = mission.icon;
            const Art = mission.art;

            return (
              <motion.div
                key={mission.title}
                className="vm-card-wrap"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.65, delay: index * 0.15 }}
              >
                <article className="vm-mission-card">
                  <Art />

                  <div className="vm-mission-head">
                    <div className="vm-mission-icon">
                      <Icon size={21} />
                    </div>
                    <span className="vm-mission-label">{mission.label}</span>
                  </div>

                  <h3>{mission.title}</h3>

                  <p>{mission.description}</p>

                  <div className="vm-mission-bottom">
                    <span>Part of our purpose</span>
                    <ArrowUpRight size={18} />
                  </div>
                </article>
              </motion.div>
            );
          })}
        </div>

        {/* CLOSING STATEMENT */}
        <motion.div
          className="vm-closing"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="vm-closing-icon">
            <Lightbulb size={19} />
          </div>

          <p>
            More than finding events, it&apos;s about discovering the
            experiences that bring people together.
          </p>
        </motion.div>
      </div>
    </section>
  );
};

export default VisionMission;