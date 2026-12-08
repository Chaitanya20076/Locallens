import { useEffect, useRef } from "react";
import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { ArrowUpRight, Compass, MapPin, CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";
import "./FinalCTA.css";

/* Local happenings that only appear when the "lens" passes over them */
const PINS = [
  { x: 12, y: 30, label: "Open mic night" },
  { x: 84, y: 20, label: "Street food fest" },
  { x: 90, y: 62, label: "Indie gig" },
  { x: 74, y: 84, label: "Art walk" },
  { x: 20, y: 78, label: "Sunday run club" },
  { x: 44, y: 9, label: "Book swap" },
  { x: 55, y: 92, label: "Heritage walk" },
];

const LENS_RADIUS = 120;

/* Defined outside the component so re-renders never remount the words */
const Words = ({ text, variants }) =>
  text.split(" ").map((w, i, arr) => (
    <span key={`${w}-${i}`}>
      <motion.span className="about-cta-word" variants={variants}>
        {w}
      </motion.span>
      {i < arr.length - 1 ? " " : ""}
    </span>
  ));

const FinalCTA = () => {
  const sectionRef = useRef(null);
  const pointerActive = useRef(false);
  const inView = useInView(sectionRef, { margin: "120px" });
  const reduceMotion = useReducedMotion();

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 80, damping: 20, mass: 0.8 });
  const sy = useSpring(y, { stiffness: 80, damping: 20, mass: 0.8 });

  const mask = useMotionTemplate`radial-gradient(circle ${LENS_RADIUS}px at ${sx}px ${sy}px, #000 0%, #000 60%, transparent 100%)`;

  /* Start the lens in the centre so there is no corner flash */
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const cx = el.offsetWidth * 0.5;
    const cy = el.offsetHeight * 0.5;
    x.set(cx);
    y.set(cy);
    sx.jump(cx);
    sy.jump(cy);
  }, [x, y, sx, sy]);

  /* When nobody is pointing, the lens wanders the city on its own */
  useAnimationFrame((time) => {
    if (reduceMotion || !inView || pointerActive.current) return;
    const el = sectionRef.current;
    if (!el) return;
    const t = time / 1000;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    x.set(w * (0.5 + 0.34 * Math.sin(t * 0.42)));
    y.set(h * (0.5 + 0.3 * Math.sin(t * 0.58 + 1.2)));
  });

  const handlePointerMove = (e) => {
    if (e.pointerType !== "mouse" || reduceMotion) return;
    const rect = sectionRef.current.getBoundingClientRect();
    pointerActive.current = true;
    x.set(e.clientX - rect.left);
    y.set(e.clientY - rect.top);
  };

  const handlePointerLeave = () => {
    pointerActive.current = false;
  };

  /* Headline: each word pulls into focus, like a lens finding its subject */
  const headline = {
    hidden: {},
    show: { transition: { staggerChildren: reduceMotion ? 0 : 0.07, delayChildren: 0.15 } },
  };
  const word = {
    hidden: reduceMotion
      ? { opacity: 0 }
      : { opacity: 0, y: 14, filter: "blur(10px)" },
    show: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
    },
  };

  const reveal = (delay = 0) => ({
    initial: { opacity: 0, y: reduceMotion ? 0 : 16 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] },
  });

  return (
    <section
      ref={sectionRef}
      className="about-final-cta"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="about-cta-glow about-cta-glow-one" aria-hidden="true" />
      <div className="about-cta-glow about-cta-glow-two" aria-hidden="true" />

      {/* Layer 1: the city, barely there */}
      <div className="about-cta-map" aria-hidden="true" />

      {/* Layer 2: the same city, lit up and full of events, visible only under the lens */}
      <motion.div
        className="about-cta-map about-cta-map-lit"
        aria-hidden="true"
        style={{ maskImage: mask, WebkitMaskImage: mask }}
      >
        {PINS.map((pin, i) => (
          <span
            key={pin.label}
            className="about-cta-pin"
            style={{ left: `${pin.x}%`, top: `${pin.y}%`, "--d": `${i * 0.6}s` }}
          >
            <i />
            <b>{pin.label}</b>
          </span>
        ))}
      </motion.div>

      {/* The lens itself */}
      <motion.div
        className="about-cta-lens"
        aria-hidden="true"
        style={{ x: sx, y: sy }}
      >
        <span className="about-cta-lens-ring" />
        <span className="about-cta-lens-ticks" />
      </motion.div>

      <div className="about-cta-content">
        <motion.div
          className="about-cta-icon"
          initial={{ opacity: 0, scale: 0.8, rotate: reduceMotion ? 0 : -50 }}
          whileInView={{
            opacity: 1,
            scale: 1,
            rotate: reduceMotion ? 0 : [-50, 16, -7, 0],
          }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, ease: "easeOut" }}
        >
          <Compass size={32} strokeWidth={1.5} />
        </motion.div>

        <motion.h2
          variants={headline}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          aria-label="Your city has more to offer. Go discover it."
        >
          <span className="about-cta-line" aria-hidden="true">
            <Words text="Your city has more" variants={word} />
          </span>
          <span className="about-cta-line" aria-hidden="true">
            <Words text="to offer." variants={word} />{" "}
            <span className="about-cta-underlined">
              <Words text="Go discover it." variants={word} />
              <svg
                className="about-cta-stroke"
                viewBox="0 0 300 14"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <motion.path
                  d="M3 9 C 60 2, 120 12, 190 6 S 270 4, 297 8"
                  fill="none"
                  strokeWidth="3"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9, delay: 1.1, ease: "easeInOut" }}
                />
              </svg>
            </span>
          </span>
        </motion.h2>

        <motion.p {...reveal(0.35)}>
          From local celebrations to new ideas and unexpected connections,
          there's always something happening around you. Start exploring
          with LocalLens.
        </motion.p>

        <motion.div className="about-cta-actions" {...reveal(0.5)}>
          <Link to="/events" className="about-cta-primary">
            <span>Explore events</span>
            <ArrowUpRight size={18} />
          </Link>

          <Link to="/signup" className="about-cta-secondary">
            <span>Join our community</span>
            <ArrowUpRight size={18} />
          </Link>
        </motion.div>

        <motion.div
          className="about-cta-bottom-note"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.8 }}
        >
          <span>
            <MapPin size={14} /> Starting with Bengaluru
          </span>
          <span className="about-cta-note-divider" aria-hidden="true" />
          <span>
            <CalendarDays size={14} /> Discover what's happening
          </span>
        </motion.div>
      </div>
    </section>
  );
};

export default FinalCTA;