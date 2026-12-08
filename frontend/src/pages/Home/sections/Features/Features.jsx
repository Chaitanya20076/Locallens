import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import {
  MapPin,
  Sparkles,
  ShieldCheck,
  CalendarDays,
  Languages,
  Heart,
  ArrowUpRight,
  Compass,
  Navigation,
  Bell,
  Check,
  Link2,
  Palette,
  Code2,
  GraduationCap,
  Music2,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import "./Features.css";

/* ---------------------------------------------------------------- */
/* DATA                                                             */
/* ---------------------------------------------------------------- */

const SWEEP_SECONDS = 8;

/* angle = clockwise from north, r = distance from centre (% of radar) */
const pins = [
  { id: "festival", label: "Festival", icon: Palette, angle: 32, r: 36 },
  { id: "tech", label: "Hack night", icon: Code2, angle: 98, r: 31 },
  { id: "learn", label: "Workshop", icon: GraduationCap, angle: 158, r: 33 },
  { id: "music", label: "Live music", icon: Music2, angle: 232, r: 33 },
  { id: "meet", label: "Meetup", icon: Users, angle: 306, r: 36 },
].map((p) => {
  const rad = (p.angle * Math.PI) / 180;
  return {
    ...p,
    x: 50 + p.r * Math.sin(rad),
    y: 50 - p.r * Math.cos(rad),
    delay: (p.angle / 360) * SWEEP_SECONDS,
  };
});

/* ---------------------------------------------------------------- */
/* FEATURE SCENES — tiny live illustrations, one per feature        */
/* ---------------------------------------------------------------- */

const NearbyScene = () => (
  <div className="sc-near">
    <span className="sc-ring" />
    <span className="sc-ring" />
    <span className="sc-ring" />
    <span className="sc-pin">
      <MapPin size={16} />
    </span>
    <i className="sc-spot sc-spot-1" />
    <i className="sc-spot sc-spot-2" />
    <i className="sc-spot sc-spot-3" />
  </div>
);

const AiScene = () => (
  <div className="sc-ai">
    <div className="sc-bubble sc-q">
      <span className="sc-q-text">Jazz this weekend?</span>
    </div>
    <div className="sc-bubble sc-a">
      <span className="sc-dots">
        <i />
        <i />
        <i />
      </span>
      <span className="sc-a-text">
        <Sparkles size={11} /> 3 events near you
      </span>
    </div>
  </div>
);

const infoRows = [
  { icon: CalendarDays, w: "72%" },
  { icon: MapPin, w: "56%" },
  { icon: Link2, w: "84%" },
];

const InfoScene = () => (
  <div className="sc-info">
    {infoRows.map(({ icon: RowIcon, w }, i) => (
      <div className="sc-row" key={i} style={{ "--i": i, "--w": w }}>
        <span className="sc-row-ico">
          <RowIcon size={12} />
        </span>
        <span className="sc-track">
          <span className="sc-bar" />
        </span>
        <Check className="sc-check" size={14} strokeWidth={3} />
      </div>
    ))}
  </div>
);

const days = ["M", "T", "W", "T", "F", "S", "S"];
const picks = { 2: 0, 4: 1, 5: 2 };

const PlanScene = () => (
  <div className="sc-plan">
    <div className="sc-week">
      {days.map((d, i) => (
        <span
          key={i}
          className={`sc-day${i in picks ? " is-pick" : ""}`}
          style={i in picks ? { "--k": picks[i] } : undefined}
        >
          {d}
        </span>
      ))}
    </div>
    <span className="sc-remind">
      <Bell size={12} /> Reminders on
    </span>
  </div>
);

const LocalScene = () => (
  <div className="sc-lang">
    <span className="sc-word sc-w1">Hello</span>
    <span className="sc-word sc-w2">ನಮಸ್ಕಾರ</span>
    <span className="sc-word sc-w3">नमस्ते</span>
    <span className="sc-lang-chip">
      <Languages size={12} /> Made for every community
    </span>
  </div>
);

const interests = ["Live music", "Tech", "Art", "Learning"];

const PersonalScene = () => (
  <div className="sc-like">
    <Heart className="sc-heart" size={16} />
    <div className="sc-chips">
      {interests.map((c, i) => (
        <span key={c} className="sc-chip" style={{ "--i": i }}>
          {c}
        </span>
      ))}
    </div>
  </div>
);

const features = [
  {
    id: "location",
    icon: MapPin,
    title: "Discover what's nearby",
    description:
      "Find events, festivals and experiences happening around your location instead of searching across countless platforms.",
    tag: "Location-based",
    Scene: NearbyScene,
  },
  {
    id: "ai",
    icon: Sparkles,
    title: "Your AI event guide",
    description:
      "Ask questions in natural language and get help discovering events, understanding details and exploring your interests.",
    tag: "AI-powered",
    Scene: AiScene,
  },
  {
    id: "info",
    icon: ShieldCheck,
    title: "Event information in one place",
    description:
      "Find important details such as dates, venues, descriptions and official registration links together.",
    tag: "Informed discovery",
    Scene: InfoScene,
  },
  {
    id: "planning",
    icon: CalendarDays,
    title: "Plan your experiences",
    description:
      "Keep track of interesting events and make it easier to organise the experiences you don't want to miss.",
    tag: "Smart planning",
    Scene: PlanScene,
  },
  {
    id: "language",
    icon: Languages,
    title: "A more local experience",
    description:
      "Explore local happenings and make event discovery more accessible to people from different communities.",
    tag: "Local access",
    Scene: LocalScene,
  },
  {
    id: "personal",
    icon: Heart,
    title: "Discover what you love",
    description:
      "Explore different categories and build a collection of experiences that match your interests.",
    tag: "Personalised discovery",
    Scene: PersonalScene,
  },
];

const contourScales = [0.16, 0.28, 0.4, 0.52, 0.64, 0.76, 0.88, 1];

/* ---------------------------------------------------------------- */
/* COMPONENT                                                        */
/* ---------------------------------------------------------------- */

const Features = () => {
  const sectionRef = useRef(null);
  const live = useInView(sectionRef, { amount: 0.1 });

  /* soft light that follows the cursor inside a card */
  const handleMove = (e) => {
    const card = e.currentTarget;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--cx", `${e.clientX - r.left}px`);
    card.style.setProperty("--cy", `${e.clientY - r.top}px`);
  };

  return (
    <section
      className={`features-section${live ? " is-live" : ""}`}
      id="features"
      ref={sectionRef}
    >
      {/* contour-map background */}
      <div className="fx-bg" aria-hidden="true">
        <svg className="fx-contours fx-contours-a" viewBox="0 0 800 800">
          <defs>
            <path
              id="fx-blob"
              d="M400 90 C 560 70, 720 200, 700 380 C 680 560, 560 720, 390 710 C 220 700, 90 580, 100 400 C 110 220, 250 110, 400 90 Z"
            />
          </defs>
          {contourScales.map((s) => (
            <use
              key={s}
              href="#fx-blob"
              transform={`translate(400 400) scale(${s}) translate(-400 -400)`}
            />
          ))}
        </svg>
        <svg className="fx-contours fx-contours-b" viewBox="0 0 800 800">
          {contourScales.map((s) => (
            <use
              key={s}
              href="#fx-blob"
              transform={`translate(400 400) scale(${s}) translate(-400 -400)`}
            />
          ))}
        </svg>
      </div>

      <div className="features-container">
        {/* HEADING */}
        <motion.div
          className="fx-heading"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <div className="fx-eyebrow">
            <Compass size={15} />
            The LocalLens experience
          </div>

          <h2>
            Discovery, made{" "}
            <span className="fx-circled">
              effortless.
              <svg
                className="fx-circle-line"
                viewBox="0 0 330 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <motion.path
                  d="M60 22 C 150 4, 296 14, 314 48 C 330 84, 190 98, 108 90 C 28 82, 4 52, 30 30 C 52 12, 130 6, 200 10"
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.2, delay: 0.5, ease: "easeInOut" }}
                />
              </svg>
            </span>
          </h2>

          <p>
            Less searching. More experiencing. Everything you need to
            discover and explore your local world.
          </p>
        </motion.div>

        <div className="fx-layout">
          {/* SHOWCASE — a live radar of your area */}
          <motion.div
            className="fx-showcase"
            initial={{ opacity: 0, x: -35 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <div className="fx-glow" />

            <div className="fx-showcase-top">
              <span>Your local discovery companion</span>
              <Sparkles size={18} className="fx-twinkle" />
            </div>

            <div className="fx-radar" role="img" aria-label="Radar finding events around you">
              <div className="fx-disc">
                <span className="fx-ring fx-ring-1" />
                <span className="fx-ring fx-ring-2" />
                <span className="fx-ring fx-ring-3" />
                <span className="fx-axis fx-axis-x" />
                <span className="fx-axis fx-axis-y" />
                <span className="fx-sweep" />
              </div>

              <span className="fx-you" />

              {pins.map(({ id, label, icon: PinIcon, x, y, delay }) => (
                <div
                  key={id}
                  className="fx-pin"
                  style={{ left: `${x}%`, top: `${y}%`, "--delay": `${delay}s` }}
                >
                  <span className="fx-pin-dot">
                    <PinIcon size={15} />
                  </span>
                  <span className="fx-pin-label">{label}</span>
                </div>
              ))}
            </div>

            <div className="fx-found">
              <div className="fx-found-icon">
                <Navigation size={18} />
              </div>
              <div className="fx-found-text">
                <span>Right now, near you</span>
                <div className="fx-ticker">
                  {pins.map(({ id, label, delay }) => (
                    <strong key={id} style={{ "--delay": `${delay}s` }}>
                      {label} found nearby
                    </strong>
                  ))}
                </div>
              </div>
            </div>

            <div className="fx-showcase-footer">
              <span className="fx-footer-dot" />
              Made for curious minds
            </div>
          </motion.div>

          {/* FEATURE CARDS */}
          <div className="fx-grid">
            {features.map(({ id, icon: Icon, title, description, tag, Scene }, index) => (
              <motion.article
                className="fx-card"
                key={id}
                onPointerMove={handleMove}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.55, delay: (index % 2) * 0.1 }}
              >
                <div className="fx-scene" aria-hidden="true">
                  <Scene />
                </div>

                <div className="fx-card-copy">
                  <span className="fx-tag">
                    <Icon size={14} />
                    {tag}
                  </span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </motion.article>
            ))}
          </div>
        </div>

        {/* BOTTOM STRIP */}
        <motion.div
          className="fx-bottom"
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="fx-bottom-content">
            <div className="fx-bottom-icon">
              <Bell size={19} />
            </div>
            <div>
              <strong>Never stop exploring.</strong>
              <p>
                Your next memorable experience could be just around the corner.
              </p>
            </div>
          </div>

          <Link to="/events" className="fx-bottom-link">
            Explore LocalLens
            <ArrowUpRight size={18} />
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

export default Features;