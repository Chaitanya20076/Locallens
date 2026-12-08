import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useInView,
  useReducedMotion,
} from "framer-motion";
import {
  ArrowUpRight,
  Sparkles,
  MapPin,
  Compass,
  CalendarDays,
  Globe2,
  Heart,
  WandSparkles,
  CheckCircle2,
  Navigation,
} from "lucide-react";
import { Link } from "react-router-dom";
import "./AboutLocalLens.css";

/* =========================================
   DATA
   The card tells the story of the three highlights, one at a time:
   0  Local-first discovery   -> a radar sweeps the map and finds events nearby
   1  AI-powered assistance   -> you ask, the AI answers and draws the route
   2  Everything in one place -> scattered events fly into one tidy list
========================================= */

const PHASE_MS = 5600;

const highlights = [
  {
    icon: MapPin,
    title: "Local-first discovery",
    description:
      "Explore events and experiences happening around your city and nearby communities.",
  },
  {
    icon: Sparkles,
    title: "AI-powered assistance",
    description:
      "Get help understanding event details and finding experiences that match your interests.",
  },
  {
    icon: Globe2,
    title: "Everything in one place",
    description:
      "Bring festivals, workshops, hackathons and community experiences together.",
  },
];

/* Each icon does one small thing when its highlight becomes active */
const iconMotion = [
  { animate: { y: [0, -8, 0, -3, 0] }, transition: { duration: 0.7 } },
  {
    animate: { rotate: [0, 18, -12, 0], scale: [1, 1.25, 1] },
    transition: { duration: 0.8 },
  },
  { animate: { rotate: 360 }, transition: { duration: 1.1, ease: "easeInOut" } },
];

const orbitItems = [
  { icon: CalendarDays, className: "about-orbit-one" },
  { icon: Heart, className: "about-orbit-two" },
  { icon: Globe2, className: "about-orbit-three" },
  { icon: Sparkles, className: "about-orbit-four" },
];

/* Radar: events around the "you are here" pin.
   Each blip lights up exactly when the sweep passes it. */
const RADAR_PERIOD = 3.4;
const RADAR_CENTER = { x: 51, y: 41 };

const radarPins = [
  { left: 23, top: 25 },
  { left: 82, top: 28 },
  { left: 76, top: 68 },
  { left: 30, top: 72 },
  { left: 62, top: 13 },
  { left: 91, top: 52 },
].map((pin) => {
  const dx = ((pin.left - RADAR_CENTER.x) / 100) * 300;
  const dy = ((pin.top - RADAR_CENTER.y) / 100) * 190;
  const angle = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;

  return { ...pin, delay: Number(((angle / 360) * RADAR_PERIOD).toFixed(2)) };
});

const blipDelays = radarPins.map((pin) => pin.delay).sort((a, b) => a - b);

/* Everything-in-one-place: where each event type starts, before it flies in */
const gatherItems = [
  { label: "Festival", meta: "Sat, Jayanagar", from: { x: -130, y: -62, rotate: -12 } },
  { label: "Hackathon", meta: "Sun, Koramangala", from: { x: 126, y: -52, rotate: 10 } },
  { label: "Workshop", meta: "Mon, Indiranagar", from: { x: -122, y: 64, rotate: 8 } },
  { label: "Concert", meta: "Fri, Whitefield", from: { x: 132, y: 70, rotate: -9 } },
];

/* Background: paths that all flow into the same place */
const flowPaths = [
  "M-20 40 C 150 60, 200 200, 265 300",
  "M-20 230 C 120 210, 200 270, 265 300",
  "M-20 560 C 140 540, 210 380, 265 300",
  "M300 -20 C 290 100, 275 200, 265 300",
  "M330 620 C 300 500, 280 400, 265 300",
];

/* =========================================
   MOTION VARIANTS
========================================= */

const contentVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

const rise = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

/* =========================================
   MAP OVERLAYS
========================================= */

/* 0 — live counter that ticks up as the radar sweep finds each event */
const RadarCount = () => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const timers = blipDelays.map((delay, index) =>
      setTimeout(() => setCount(index + 1), delay * 1000 + 150)
    );

    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <motion.div
      className="map-chip"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 4 }}
      transition={{ duration: 0.3 }}
    >
      <MapPin size={11} />
      <span>
        <b>{count}</b> events near you
      </span>
    </motion.div>
  );
};

/* 1 — ask, think, answer, route */
const AiPhase = () => (
  <motion.div
    className="map-ai"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.25 }}
  >
    <motion.div
      className="map-ai-bubble"
      initial={{ opacity: 0, y: 6, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: 0.2, duration: 0.35 }}
    >
      Something fun this weekend?
    </motion.div>

    <div className="map-ai-typing">
      <i />
      <i />
      <i />
    </div>

    <svg
      className="map-ai-route"
      viewBox="0 0 299 190"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <motion.path
        d="M153 78 C 176 66, 196 108, 226 128"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 2.3, duration: 0.8, ease: "easeInOut" }}
      />
    </svg>

    <motion.span
      className="map-ai-dest"
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 3, type: "spring", stiffness: 420, damping: 14 }}
    />

    <motion.div
      className="map-ai-answer"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 2, duration: 0.4 }}
    >
      <Sparkles size={13} />
      <span>
        <b>Open mic night</b>
        Indiranagar, Sat 7 PM
      </span>
    </motion.div>
  </motion.div>
);

/* 2 — scattered events fly in and line up */
const GatherPhase = () => (
  <motion.div
    className="map-gather"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.2 }}
  >
    {gatherItems.map((item, index) => (
      <motion.div
        key={item.label}
        className="map-gather-chip"
        initial={{
          opacity: 0,
          scale: 0.8,
          x: item.from.x,
          y: item.from.y,
          rotate: item.from.rotate,
        }}
        animate={{ opacity: 1, scale: 1, x: 0, y: 0, rotate: 0 }}
        transition={{
          type: "spring",
          stiffness: 120,
          damping: 16,
          delay: 0.15 + index * 0.14,
        }}
      >
        <i className={`map-gather-dot map-gather-dot-${index}`} />
        <b>{item.label}</b>
        <span>{item.meta}</span>
      </motion.div>
    ))}
  </motion.div>
);

/* =========================================
   SECTION
========================================= */

const AboutLocalLens = () => {
  const reduceMotion = useReducedMotion();
  const visualRef = useRef(null);
  const contentRef = useRef(null);
  const visualInView = useInView(visualRef, { amount: 0.35 });
  const contentInView = useInView(contentRef, { once: true, amount: 0.3 });

  const [active, setActive] = useState(reduceMotion ? 2 : 0);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    if (reduceMotion) setActive(2);
  }, [reduceMotion]);

  /* Auto-advance the story while it is on screen and nobody is pointing at it */
  useEffect(() => {
    if (reduceMotion || pinned || !visualInView) return undefined;

    const id = setTimeout(() => {
      setActive((current) => (current + 1) % highlights.length);
    }, PHASE_MS);

    return () => clearTimeout(id);
  }, [active, pinned, visualInView, reduceMotion]);

  const compassAngles = [0, 42, -28];

  return (
    <MotionConfig reducedMotion="user">
      <section className="about-local-section" id="about-locallens">
        {/* Background: every path flows into the same place */}
        <svg
          className="about-flow"
          viewBox="0 0 1000 600"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          focusable="false"
        >
          {flowPaths.map((d) => (
            <path key={d} d={d} className="about-flow-line" />
          ))}
        </svg>

        <div className="about-local-container">
          <motion.div
            className="about-visual"
            ref={visualRef}
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.96, filter: "blur(12px)" }}
            whileInView={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="about-visual-glow" />

            <div className="about-orbit orbit-outer" />
            <div className="about-orbit orbit-inner" />

            {/* Events orbiting the city */}
            <div className="about-orbit-system">
              {orbitItems.map((item, index) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.className}
                    className={`about-orbit-icon ${item.className}`}
                    style={{ "--k": index }}
                  >
                    <Icon size={19} />
                  </div>
                );
              })}

              <span className="about-orbit-dot" />
            </div>

            <motion.div
              className="about-main-card"
              initial={{ scale: 0.85, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.2 }}
            >
              <div className="about-card-top">
                <div className="about-brand-mark">
                  {/* the compass points somewhere new with every step */}
                  <motion.span
                    className="about-compass"
                    animate={{ rotate: compassAngles[active] }}
                    transition={{ type: "spring", stiffness: 60, damping: 9 }}
                  >
                    <Compass size={34} strokeWidth={1.7} />
                  </motion.span>
                  <Sparkles className="about-brand-sparkle" size={15} />
                </div>
                <span>YOUR LOCAL WORLD</span>
              </div>

              <div className="about-card-heading">
                <span>Discover more.</span>
                <strong>Experience more.</strong>
              </div>

              <div className="about-mini-map" data-phase={active}>
                <div className="map-road map-road-one" />
                <div className="map-road map-road-two" />
                <div className="map-road map-road-three" />

                {/* 0: radar sweep */}
                <div className="map-radar" />

                {radarPins.map((pin) => (
                  <div
                    key={`${pin.left}-${pin.top}`}
                    className="map-map-dot map-blip"
                    style={{
                      left: `${pin.left}%`,
                      top: `${pin.top}%`,
                      "--blip": `${pin.delay}s`,
                    }}
                  />
                ))}

                <span className="map-pin-ripple" />

                <motion.div
                  className="about-map-pin"
                  animate={{ y: [0, -7, 0], opacity: active === 2 ? 0 : 1 }}
                  transition={{
                    y: { duration: 2, repeat: Infinity },
                    opacity: { duration: 0.3 },
                  }}
                >
                  <MapPin size={26} fill="currentColor" />
                </motion.div>

                <AnimatePresence mode="wait">
                  {active === 0 && <RadarCount key="radar" />}
                  {active === 1 && <AiPhase key="ai" />}
                  {active === 2 && <GatherPhase key="gather" />}
                </AnimatePresence>
              </div>

              <div className="about-card-footer">
                <div>
                  <span className="about-footer-label">START EXPLORING</span>
                  <strong>Bengaluru, India</strong>
                </div>
                <div className="about-footer-icon">
                  <Navigation size={19} />
                </div>
              </div>
            </motion.div>

            <motion.div
              className={`about-floating-badge${
                active === 1 ? " is-thinking" : ""
              }`}
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 3.5, repeat: Infinity }}
            >
              <div className="about-floating-icon">
                <WandSparkles size={19} />
              </div>
              <div>
                <strong>Powered by AI</strong>
                <span>Discover intelligently</span>
              </div>
            </motion.div>

            <div className="about-visual-caption">
              <span className="about-caption-dot" />
              YOUR CITY. YOUR EXPERIENCES.
            </div>
          </motion.div>

          <motion.div
            className="about-local-content"
            ref={contentRef}
            variants={contentVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
          >
            <motion.div className="about-section-label" variants={rise}>
              <span className="about-label-line" />
              <span>MEET LOCALLENS</span>
            </motion.div>

            <motion.h2
              variants={rise}
              className={contentInView ? "is-in" : undefined}
            >
              Your city has
              <span className="about-heading-accent"> more to offer.</span>
              <br />
              Let’s find it.
            </motion.h2>

            <motion.p className="about-main-description" variants={rise}>
              LocalLens is an AI-powered local discovery platform that brings
              events, festivals and experiences happening around you into one
              place.
            </motion.p>

            <motion.p className="about-secondary-description" variants={rise}>
              From cultural celebrations and college hackathons to workshops,
              concerts and community gatherings, we’re making it easier to
              discover what’s happening beyond your everyday routine.
            </motion.p>

            <div
              className="about-highlights"
              style={{ "--phase-ms": `${PHASE_MS}ms` }}
            >
              {highlights.map((item, index) => {
                const Icon = item.icon;
                const isActive = active === index;

                return (
                  <motion.div
                    className={`about-highlight${isActive ? " is-active" : ""}${
                      isActive && pinned ? " is-pinned" : ""
                    }`}
                    key={item.title}
                    variants={rise}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isActive}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") {
                        setActive(index);
                        setPinned(true);
                      }
                    }}
                    onPointerLeave={(event) => {
                      if (event.pointerType === "mouse") setPinned(false);
                    }}
                    onFocus={() => {
                      setActive(index);
                      setPinned(true);
                    }}
                    onBlur={() => setPinned(false)}
                    onClick={() => setActive(index)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setActive(index);
                      }
                    }}
                  >
                    <div className="about-highlight-icon">
                      <motion.span
                        className="about-highlight-icon-inner"
                        animate={
                          isActive
                            ? iconMotion[index].animate
                            : { y: 0, rotate: 0, scale: 1 }
                        }
                        transition={
                          isActive ? iconMotion[index].transition : { duration: 0 }
                        }
                      >
                        <Icon size={20} />
                      </motion.span>
                    </div>

                    <div className="about-highlight-text">
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                    </div>

                    <CheckCircle2 className="about-highlight-check" size={17} />
                  </motion.div>
                );
              })}
            </div>

            <motion.div className="about-local-bottom" variants={rise}>
              <Link to="/about" className="about-story-link">
                Discover our story
                <ArrowUpRight size={19} />
              </Link>

              <div className="about-location-note">
                <MapPin size={15} />
                <span>Starting with Bengaluru</span>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
};

export default AboutLocalLens;