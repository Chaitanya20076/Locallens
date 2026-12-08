import { Fragment, useEffect, useRef, useState } from "react";
import {
  MotionConfig,
  motion,
  useInView,
  useReducedMotion,
} from "framer-motion";
import {
  Camera,
  MessageCircle,
  Globe,
  CalendarX,
  Search,
  ArrowUpRight,
  Sparkles,
  Radio,
  ArrowRight,
  CircleAlert,
} from "lucide-react";
import "./Problem.css";

/* =========================================
   DATA
========================================= */

const problems = [
  {
    number: "01",
    icon: Camera,
    title: "Scattered everywhere.",
    description:
      "Events are buried across Instagram posts, WhatsApp groups, websites and countless social media pages.",
    tag: "TOO MANY PLATFORMS",
    accent: "orange",
    visual: "social",
  },
  {
    number: "02",
    icon: CalendarX,
    title: "The moments you miss.",
    description:
      "Exciting festivals, college events and local experiences pass by simply because you never hear about them.",
    tag: "MISSED OPPORTUNITIES",
    accent: "navy",
    visual: "calendar",
  },
  {
    number: "03",
    icon: Search,
    title: "Where are the details?",
    description:
      "Dates, venues, registration links and important event information can be difficult to find and verify.",
    tag: "INCOMPLETE INFORMATION",
    accent: "peach",
    visual: "search",
  },
];

/* Events that drift across the background and never quite reach you */
const ghostEvents = [
  { id: "g1", label: "Hack night", top: 11, duration: 44, delay: -8, scale: 1, blur: 0 },
  { id: "g2", label: "Street food fest", top: 26, duration: 58, delay: -34, scale: 0.9, blur: 1.5 },
  { id: "g3", label: "Open mic", top: 45, duration: 40, delay: -16, scale: 1.05, blur: 0 },
  { id: "g4", label: "Pottery class", top: 62, duration: 52, delay: -42, scale: 0.92, blur: 1.2 },
  { id: "g5", label: "Film screening", top: 79, duration: 47, delay: -24, scale: 1, blur: 0 },
  { id: "g6", label: "Startup meetup", top: 91, duration: 62, delay: -52, scale: 0.88, blur: 1.8 },
];

/* Card 01: each platform keeps throwing out event chips in different directions */
const socialBubbles = [
  {
    cls: "social-instagram",
    Icon: Camera,
    pings: [
      { tx: -30, ty: -36, d: 0 },
      { tx: -14, ty: 40, d: 1.8 },
    ],
  },
  {
    cls: "social-whatsapp",
    Icon: MessageCircle,
    pings: [
      { tx: 6, ty: -44, d: 0.6 },
      { tx: 26, ty: 42, d: 2.4 },
    ],
  },
  {
    cls: "social-web",
    Icon: Globe,
    pings: [
      { tx: 42, ty: -32, d: 1.2 },
      { tx: 58, ty: 24, d: 3 },
    ],
  },
];

/* Card 02: dates (0-based) that had something happening */
const EVENT_DAYS = [2, 5, 9, 12];

/* Card 03 */
const SEARCH_QUERY = "Where is the event?";
const searchRows = [
  { label: "Event details...", status: "Date unclear" },
  { label: "Registration link...", status: "Link expired" },
  { label: "Venue information...", status: "Unverified" },
];

const signalWords = ["But", "are", "you", "finding", "out?"];

/* =========================================
   MOTION VARIANTS
========================================= */

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.16,
    },
  },
};

const revealUp = {
  hidden: {
    opacity: 0,
    y: 30,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.7,
      ease: "easeOut",
    },
  },
};

/* "finding out?" arrives like a weak signal: it cuts in and out before locking */
const signalWord = {
  hidden: { opacity: 0 },
  visible: ({ index, flicker }) => ({
    opacity: flicker ? [0, 0.7, 0.12, 0.85, 0.3, 1] : 1,
    transition: {
      duration: flicker ? 1.3 : 0.5,
      delay: 0.5 + index * 0.11,
    },
  }),
};

/* Cards arrive scattered, then settle into one tidy row */
const scatterOffsets = [
  { x: -46, y: 34, rotate: -4 },
  { x: 0, y: 62, rotate: 2.5 },
  { x: 46, y: 34, rotate: 4 },
];

const cardVariants = {
  hidden: (index) => ({
    opacity: 0,
    ...scatterOffsets[index % scatterOffsets.length],
  }),
  visible: {
    opacity: 1,
    x: 0,
    y: 0,
    rotate: 0,
    transition: {
      type: "spring",
      stiffness: 90,
      damping: 15,
      mass: 0.9,
    },
  },
};

/* =========================================
   CARD VISUALS
========================================= */

/* 01 — Scattered: platforms drift apart while event chips fly off in every direction */
const SocialVisual = () => (
  <div className="problem-social-stack">
    {socialBubbles.map(({ cls, Icon, pings }) => (
      <span className={`social-bubble ${cls}`} key={cls}>
        {pings.map((ping, index) => (
          <i
            key={index}
            className="social-ping"
            style={{
              "--tx": `${ping.tx}px`,
              "--ty": `${ping.ty}px`,
              "--pd": `${ping.d}s`,
            }}
          />
        ))}
        <Icon size={18} />
      </span>
    ))}

    <span className="social-more">+ MANY MORE</span>
  </div>
);

/* 02 — Missed: time moves through the calendar and events slip past one by one */
const CalendarVisual = ({ active }) => {
  const reduceMotion = useReducedMotion();
  const [now, setNow] = useState(reduceMotion ? 16 : -1);

  useEffect(() => {
    if (reduceMotion) setNow(16);
  }, [reduceMotion]);

  useEffect(() => {
    if (reduceMotion || !active) return undefined;

    const id = setInterval(() => {
      setNow((current) => (current >= 17 ? -1 : current + 1));
    }, 620);

    return () => clearInterval(id);
  }, [active, reduceMotion]);

  const missed = EVENT_DAYS.filter((day) => now > day).length;

  return (
    <div className="problem-calendar-visual">
      <div className="calendar-top">
        <span>YOUR CALENDAR</span>

        <div className="calendar-top-end">
          <em className="calendar-count">{missed} MISSED</em>
          <CalendarX size={17} />
        </div>
      </div>

      <div className="calendar-days">
        {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
          <span key={index}>{day}</span>
        ))}
      </div>

      <div className="calendar-dates">
        {Array.from({ length: 14 }).map((_, index) => {
          const isEvent = EVENT_DAYS.includes(index);
          const isNow = now === index;
          const isPast = now > index;

          const classes = [
            isEvent && (isPast ? "calendar-missed" : "calendar-event"),
            isNow && "calendar-now",
            isPast && !isEvent && "calendar-past",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <span key={index} className={classes}>
              {index + 1}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* 03 — Details: the search never comes back with anything complete */
const SearchVisual = ({ active }) => {
  const reduceMotion = useReducedMotion();
  const [typed, setTyped] = useState(reduceMotion ? SEARCH_QUERY.length : 0);
  const [shown, setShown] = useState(reduceMotion ? searchRows.length : 0);
  const [resolved, setResolved] = useState(reduceMotion ? searchRows.length : 0);

  useEffect(() => {
    if (reduceMotion) {
      setTyped(SEARCH_QUERY.length);
      setShown(searchRows.length);
      setResolved(searchRows.length);
    }
  }, [reduceMotion]);

  useEffect(() => {
    if (reduceMotion || !active) return undefined;

    let cancelled = false;
    let timers = [];

    const later = (fn, ms) => {
      timers.push(
        setTimeout(() => {
          if (!cancelled) fn();
        }, ms)
      );
    };

    const run = () => {
      timers = [];
      setTyped(0);
      setShown(0);
      setResolved(0);

      const typeEnd = 400 + SEARCH_QUERY.length * 65;

      for (let i = 1; i <= SEARCH_QUERY.length; i += 1) {
        later(() => setTyped(i), 400 + i * 65);
      }

      searchRows.forEach((_, i) => {
        const appear = typeEnd + 250 + i * 420;
        later(() => setShown(i + 1), appear);
        later(() => setResolved(i + 1), appear + 900);
      });

      later(run, typeEnd + 250 + (searchRows.length - 1) * 420 + 900 + 2600);
    };

    run();

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [active, reduceMotion]);

  return (
    <div className="problem-search-visual">
      <div className="search-window">
        <Search size={18} />

        <span className="search-query">
          {SEARCH_QUERY.slice(0, typed)}
          <i className="search-window-cursor" />
        </span>
      </div>

      {searchRows.map((row, index) => (
        <div
          key={row.label}
          className={`search-result search-result-${index + 1}${
            index < shown ? " is-shown" : ""
          }`}
        >
          <span className="search-result-dot" />
          {row.label}

          {index < resolved ? (
            <em className="search-result-status">{row.status}</em>
          ) : (
            <i className="search-shimmer" />
          )}
        </div>
      ))}
    </div>
  );
};

/* =========================================
   CARD
========================================= */

const ProblemCard = ({ problem, index }) => {
  const ref = useRef(null);
  const active = useInView(ref, { amount: 0.35 });
  const Icon = problem.icon;

  return (
    <motion.article
      ref={ref}
      data-active={active}
      className={`problem-card problem-card-${problem.accent}`}
      variants={cardVariants}
      custom={index}
      whileHover={{
        y: -9,
        transition: { duration: 0.25 },
      }}
    >
      <div className="problem-card-top">
        <span className="problem-number">/ {problem.number}</span>

        <div className="problem-icon">
          <Icon size={23} strokeWidth={1.8} />
        </div>
      </div>

      {/* Visual illustration */}
      <div className={`problem-mini-visual problem-mini-${problem.visual}`}>
        {problem.visual === "social" && <SocialVisual />}
        {problem.visual === "calendar" && <CalendarVisual active={active} />}
        {problem.visual === "search" && <SearchVisual active={active} />}
      </div>

      <div className="problem-card-content">
        <span className="problem-card-tag">{problem.tag}</span>

        <h3>{problem.title}</h3>

        <p>{problem.description}</p>
      </div>

      <div className="problem-card-bottom">
        <span className="problem-card-indicator">
          <span />
          A REAL DISCOVERY GAP
        </span>

        <ArrowUpRight size={18} />
      </div>

      <div className="problem-card-decoration" />
    </motion.article>
  );
};

/* =========================================
   SECTION
========================================= */

const Problem = () => {
  return (
    <MotionConfig reducedMotion="user">
      <section className="problem-section" id="problem">
        {/* Background */}
        <div className="problem-background" aria-hidden="true">
          <div className="problem-grid" />
          <div className="problem-glow problem-glow-one" />
          <div className="problem-glow problem-glow-two" />

          <div className="problem-background-decoration">
            <CircleAlert size={180} strokeWidth={0.5} />
          </div>

          {/* Events passing by, out of reach */}
          <div className="problem-drift">
            {ghostEvents.map((event) => (
              <span
                key={event.id}
                className="problem-ghost"
                style={{
                  top: `${event.top}%`,
                  "--dur": `${event.duration}s`,
                  "--delay": `${event.delay}s`,
                  "--s": event.scale,
                  "--b": `${event.blur}px`,
                }}
              >
                <i />
                {event.label}
              </span>
            ))}
          </div>
        </div>

        <div className="problem-container">
          {/* Heading */}
          <motion.div
            className="problem-heading"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
          >
            <motion.div className="problem-eyebrow" variants={revealUp}>
              <span className="problem-eyebrow-icon">
                <Radio size={15} />
              </span>
              THE PROBLEM
              <span className="problem-eyebrow-line" />
            </motion.div>

            <motion.h2 variants={revealUp}>
              Your city is happening.
              <br />
              <span className="problem-heading-signal">
                {signalWords.map((word, index) => (
                  <Fragment key={word}>
                    {index > 0 && " "}
                    <motion.span
                      className="problem-word"
                      variants={signalWord}
                      custom={{ index, flicker: index >= 3 }}
                    >
                      {word}
                    </motion.span>
                  </Fragment>
                ))}
              </span>
            </motion.h2>

            <motion.p variants={revealUp}>
              Somewhere around you, something incredible is happening. A
              festival, a workshop, a hackathon or a community gathering. The
              problem? Finding out about it shouldn’t be this difficult.
            </motion.p>
          </motion.div>

          {/* Problem cards */}
          <motion.div
            className="problem-cards"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
          >
            {problems.map((problem, index) => (
              <ProblemCard
                problem={problem}
                index={index}
                key={problem.number}
              />
            ))}
          </motion.div>

          {/* Transition statement */}
          <motion.div
            className="problem-transition"
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <div className="problem-transition-icon">
              <Sparkles size={22} />
            </div>

            <div className="problem-transition-text">
              <span>THERE’S A BETTER WAY</span>

              <h3>
                Your next great experience shouldn’t depend on{" "}
                <span>
                  <motion.span
                    className="problem-luck"
                    initial={{ opacity: 1 }}
                    whileInView={{ opacity: 0.6 }}
                    viewport={{ once: true, amount: 0.8 }}
                    transition={{ delay: 1, duration: 0.6 }}
                  >
                    luck.
                    <motion.i
                      className="problem-luck-strike"
                      aria-hidden="true"
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true, amount: 0.8 }}
                      transition={{
                        delay: 1,
                        duration: 0.6,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    />
                  </motion.span>
                </span>
              </h3>
            </div>

            <div className="problem-transition-action">
              <span>DISCOVER MORE</span>
              <ArrowRight size={19} />
            </div>
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
};

export default Problem;