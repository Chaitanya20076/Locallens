import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "framer-motion";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  Sparkles,
  Compass,
  CalendarDays,
  Music2,
  Trophy,
  Palette,
  Users,
  Globe2,
  Navigation,
} from "lucide-react";
import "./Hero.css";

/* =========================================
   DATA
========================================= */

const categories = [
  { name: "Festivals", icon: Sparkles },
  { name: "Technology", icon: Trophy },
  { name: "Music & Arts", icon: Music2 },
  { name: "Workshops", icon: Palette },
  { name: "Community", icon: Users },
];

/* Events pinned on the hidden background map (positions are % of the hero) */
const mapPins = [
  { id: "hack", label: "Hack night", left: 57, top: 13 },
  { id: "talk", label: "Founders’ talk", left: 36, top: 8 },
  { id: "food", label: "Street food fest", left: 91, top: 44 },
  { id: "mic", label: "Open mic", left: 49, top: 52 },
  { id: "run", label: "Sunday run club", left: 79, top: 82 },
  { id: "clay", label: "Pottery class", left: 4, top: 78 },
];

/* Events the discovery card cycles through; the map pin hops to each one */
const moments = [
  { text: "There is always something happening.", pin: { left: 46, top: 27 } },
  { text: "Open mic night in Indiranagar", pin: { left: 20, top: 32 } },
  { text: "Pottery workshop in Jayanagar", pin: { left: 63, top: 36 } },
  { text: "Hack night near Koramangala", pin: { left: 33, top: 18 } },
];

/* =========================================
   TOPOGRAPHIC CONTOURS
   Generated once, deterministic (no randomness
   so server and client markup always match)
========================================= */

const contourClusters = [
  { cx: 770, cy: 250, rx: 250, ry: 180, rings: 9, seed: 1.3 },
  { cx: 170, cy: 590, rx: 230, ry: 140, rings: 7, seed: 4.1 },
  { cx: 540, cy: 690, rx: 210, ry: 110, rings: 5, seed: 2.7 },
  { cx: 110, cy: 70, rx: 150, ry: 90, rings: 5, seed: 5.9 },
];

const smoothClosedPath = (points) => {
  const n = points.length;
  let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;

  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];

    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;

    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }

  return `${d}Z`;
};

const buildContours = () => {
  const paths = [];
  const steps = 16;

  contourClusters.forEach((cluster, clusterIndex) => {
    for (let ring = 0; ring < cluster.rings; ring += 1) {
      const t = (ring + 1) / cluster.rings;
      const points = [];

      for (let j = 0; j < steps; j += 1) {
        const a = (j / steps) * Math.PI * 2;
        const wobble =
          0.5 * Math.sin(2 * a + cluster.seed + ring * 0.35) +
          0.3 * Math.sin(3 * a + cluster.seed * 1.7 - ring * 0.5) +
          0.2 * Math.sin(5 * a + cluster.seed * 2.3 + ring * 0.2);
        const factor = t * (1 + 0.16 * wobble * (0.4 + t));

        points.push([
          cluster.cx + Math.cos(a) * cluster.rx * factor,
          cluster.cy + Math.sin(a) * cluster.ry * factor,
        ]);
      }

      paths.push({
        id: `${clusterIndex}-${ring}`,
        d: smoothClosedPath(points),
        order: ring + clusterIndex * 2,
        major: ring % 3 === 2,
      });
    }
  });

  return paths;
};

const contourPaths = buildContours();

const TopoLines = () => (
  <svg
    className="hero-topo"
    viewBox="0 0 1000 700"
    preserveAspectRatio="xMidYMid slice"
    focusable="false"
  >
    {contourPaths.map((path) => (
      <path
        key={path.id}
        d={path.d}
        pathLength="1"
        className={`hero-contour${path.major ? " hero-contour-major" : ""}`}
        style={{ "--i": path.order }}
      />
    ))}
  </svg>
);

/* =========================================
   MOTION VARIANTS
   Theme: everything "comes into focus",
   like a lens finding its subject.
========================================= */

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.13,
    },
  },
};

const focusIn = {
  hidden: {
    opacity: 0,
    y: 18,
    filter: "blur(8px)",
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.85,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const headlineVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.16,
    },
  },
};

const focusPullLine = {
  hidden: {
    opacity: 0,
    y: 12,
    scale: 1.03,
    filter: "blur(16px)",
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: {
      duration: 1,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

/* =========================================
   COMPONENT
========================================= */

const Hero = () => {
  const sectionRef = useRef(null);
  const backgroundRef = useRef(null);
  const visualRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [momentIndex, setMomentIndex] = useState(0);

  const moment = moments[momentIndex];

  /* The "lens": a soft spotlight that reveals the hidden map under the grid.
     Mouse  -> follows the cursor
     Touch  -> tap to drop the lens, otherwise it roams on its own
     Idle   -> roams on its own
     Runs only while the hero is on screen. */
  useEffect(() => {
    const section = sectionRef.current;
    const background = backgroundRef.current;
    const visual = visualRef.current;

    if (!section || !background) return undefined;

    const bounds = section.getBoundingClientRect();
    const lens = {
      x: bounds.width * 0.7,
      y: bounds.height * 0.34,
      tx: bounds.width * 0.7,
      ty: bounds.height * 0.34,
      px: 0,
      py: 0,
      tpx: 0,
      tpy: 0,
      w: bounds.width,
      h: bounds.height,
      lastPointer: -Infinity,
      raf: 0,
    };

    const paint = () => {
      background.style.setProperty("--lens-x", `${lens.x.toFixed(1)}px`);
      background.style.setProperty("--lens-y", `${lens.y.toFixed(1)}px`);

      if (visual) {
        visual.style.setProperty("--px", lens.px.toFixed(3));
        visual.style.setProperty("--py", lens.py.toFixed(3));
      }
    };

    paint();

    if (reduceMotion) return undefined;

    const measure = () => {
      const rect = section.getBoundingClientRect();
      lens.w = rect.width;
      lens.h = rect.height;
    };

    const onPointer = (event) => {
      const rect = section.getBoundingClientRect();
      lens.tx = event.clientX - rect.left;
      lens.ty = event.clientY - rect.top;
      lens.lastPointer = performance.now();

      if (event.pointerType === "mouse" || event.pointerType === "pen") {
        lens.tpx = (lens.tx / rect.width - 0.5) * 2;
        lens.tpy = (lens.ty / rect.height - 0.5) * 2;
      }
    };

    const onLeave = () => {
      lens.lastPointer = -Infinity;
      lens.tpx = 0;
      lens.tpy = 0;
    };

    const tick = (now) => {
      const idle = now - lens.lastPointer > 2600;

      if (idle) {
        lens.tx = lens.w * (0.52 + 0.36 * Math.sin(now * 0.00032));
        lens.ty = lens.h * (0.45 + 0.28 * Math.sin(now * 0.00049 + 1.2));
      }

      const follow = idle ? 0.035 : 0.14;
      lens.x += (lens.tx - lens.x) * follow;
      lens.y += (lens.ty - lens.y) * follow;
      lens.px += (lens.tpx - lens.px) * 0.08;
      lens.py += (lens.tpy - lens.py) * 0.08;

      paint();
      lens.raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!lens.raf) lens.raf = requestAnimationFrame(tick);
    };

    const stop = () => {
      cancelAnimationFrame(lens.raf);
      lens.raf = 0;
    };

    section.addEventListener("pointermove", onPointer, { passive: true });
    section.addEventListener("pointerdown", onPointer, { passive: true });
    section.addEventListener("pointerleave", onLeave);

    let resizeObserver;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(measure);
      resizeObserver.observe(section);
    }

    let intersectionObserver;
    if (typeof IntersectionObserver !== "undefined") {
      intersectionObserver = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) start();
        else stop();
      });
      intersectionObserver.observe(section);
    } else {
      start();
    }

    return () => {
      stop();
      section.removeEventListener("pointermove", onPointer);
      section.removeEventListener("pointerdown", onPointer);
      section.removeEventListener("pointerleave", onLeave);
      if (resizeObserver) resizeObserver.disconnect();
      if (intersectionObserver) intersectionObserver.disconnect();
    };
  }, [reduceMotion]);

  /* Discovery card ticker */
  useEffect(() => {
    if (reduceMotion) return undefined;

    const id = setInterval(() => {
      setMomentIndex((index) => (index + 1) % moments.length);
    }, 3800);

    return () => clearInterval(id);
  }, [reduceMotion]);

  return (
    <MotionConfig reducedMotion="user">
      <section className="hero-section" ref={sectionRef}>
        {/* Background atmosphere */}
        <div className="hero-background" ref={backgroundRef} aria-hidden="true">
          <div className="hero-grid" />
          <div className="hero-glow hero-glow-one" />
          <div className="hero-glow hero-glow-two" />
          <div className="hero-glow hero-glow-three" />

          {/* Resting map: faint contour lines and quiet event dots */}
          <div className="hero-map hero-map-base">
            <TopoLines />

            {mapPins.map((pin) => (
              <span
                key={pin.id}
                className="hero-pin-quiet"
                style={{ left: `${pin.left}%`, top: `${pin.top}%` }}
              />
            ))}
          </div>

          {/* Lit map: only visible inside the lens */}
          <div className="hero-map hero-map-lit">
            <div className="hero-grid hero-grid-lit" />
            <TopoLines />

            {mapPins.map((pin, index) => (
              <span
                key={pin.id}
                className="hero-pin"
                style={{
                  left: `${pin.left}%`,
                  top: `${pin.top}%`,
                  "--pin-delay": `${index * -0.55}s`,
                }}
              >
                <i className="hero-pin-ripple" />
                <i className="hero-pin-dot" />
                <b>{pin.label}</b>
              </span>
            ))}
          </div>

          {/* Lens reticle */}
          <div className="hero-lens-reticle">
            <span />
          </div>
        </div>

        <div className="hero-container">
          {/* LEFT CONTENT */}
          <motion.div
            className="hero-content"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div className="hero-eyebrow" variants={focusIn}>
              <span className="hero-eyebrow-icon">
                <Sparkles size={15} />
              </span>

              <span>DISCOVER YOUR LOCAL WORLD</span>

              <span className="hero-eyebrow-divider" />

              <span className="hero-eyebrow-location">BENGALURU</span>
            </motion.div>

            <motion.h1 variants={headlineVariants}>
              <motion.span className="hero-line" variants={focusPullLine}>
                Your city is full
              </motion.span>

              <motion.span className="hero-line" variants={focusPullLine}>
                of{" "}
                <span className="hero-focus-word">
                  moments
                  <i className="hero-bracket hero-bracket-tl" aria-hidden="true" />
                  <i className="hero-bracket hero-bracket-tr" aria-hidden="true" />
                  <i className="hero-bracket hero-bracket-bl" aria-hidden="true" />
                  <i className="hero-bracket hero-bracket-br" aria-hidden="true" />
                </span>
              </motion.span>

              <motion.span className="hero-line" variants={focusPullLine}>
                waiting to be
              </motion.span>

              <motion.span className="hero-line" variants={focusPullLine}>
                discovered.
              </motion.span>
            </motion.h1>

            <motion.p className="hero-description" variants={focusIn}>
              From vibrant festivals and college events to workshops,
              competitions and hidden local experiences. Discover what’s
              happening around you, all in one place.
            </motion.p>

            <motion.div className="hero-actions" variants={focusIn}>
              <Link to="/events" className="hero-primary-button">
                Explore Events
                <ArrowRight size={19} />
              </Link>

              <Link to="/about" className="hero-secondary-button">
                <Compass size={18} />
                Discover LocalLens
              </Link>
            </motion.div>

            <motion.div className="hero-location-note" variants={focusIn}>
              <div className="hero-location-icon">
                <MapPin size={17} />
              </div>

              <div>
                <strong>Starting with Bengaluru</strong>
                <span>Your neighbourhood has stories to tell.</span>
              </div>
            </motion.div>
          </motion.div>

          {/* RIGHT VISUAL */}
          <motion.div
            className="hero-visual"
            ref={visualRef}
            initial={{ opacity: 0, scale: 0.92, x: 30, filter: "blur(10px)" }}
            animate={{ opacity: 1, scale: 1, x: 0, filter: "blur(0px)" }}
            transition={{
              duration: 1.1,
              delay: 0.2,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <div className="hero-visual-glow" />

            {/* Orbit rings */}
            <div className="hero-orbit hero-orbit-one" />
            <div className="hero-orbit hero-orbit-two" />
            <div className="hero-orbit hero-orbit-three" />

            {/* Main discovery card */}
            <motion.div
              className="hero-discovery-card"
              animate={{ y: [0, -8, 0] }}
              transition={{
                duration: 6,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <div className="hero-discovery-top">
                <div>
                  <span className="hero-card-eyebrow">
                    <Sparkles size={13} />
                    YOUR LOCAL DISCOVERY GUIDE
                  </span>

                  <h2>
                    Find your next
                    <br />
                    <span>great experience.</span>
                  </h2>
                </div>

                <div className="hero-compass-icon">
                  <Compass size={26} />
                </div>
              </div>

              {/* Illustrated visual */}
              <div className="hero-discovery-art">
                <div className="hero-art-sun" />
                <div className="hero-art-circle" />

                <div className="hero-art-landscape">
                  <div className="hero-art-hill hero-art-hill-one" />
                  <div className="hero-art-hill hero-art-hill-two" />
                  <div className="hero-art-hill hero-art-hill-three" />
                </div>

                {/* The pin hops from event to event */}
                <motion.div
                  className="hero-art-pin"
                  initial={false}
                  animate={{
                    left: `${moment.pin.left}%`,
                    top: `${moment.pin.top}%`,
                  }}
                  transition={{ type: "spring", stiffness: 70, damping: 15 }}
                >
                  <span className="hero-art-ripple" />

                  <motion.div
                    key={momentIndex}
                    className="hero-art-hop"
                    initial={{ y: -16, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 360, damping: 14 }}
                  >
                    <div className="hero-art-location">
                      <MapPin size={22} />
                    </div>
                  </motion.div>
                </motion.div>

                <div className="hero-art-star hero-art-star-one">
                  <Sparkles size={18} />
                </div>

                <div className="hero-art-star hero-art-star-two">
                  <Sparkles size={13} />
                </div>

                <div className="hero-art-caption">
                  <span>EXPLORE BEYOND THE ORDINARY</span>

                  <AnimatePresence mode="wait">
                    <motion.strong
                      key={momentIndex}
                      initial={{ opacity: 0, y: 6, filter: "blur(6px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, y: -4, filter: "blur(6px)" }}
                      transition={{ duration: 0.4, ease: "easeOut" }}
                    >
                      {moment.text}
                    </motion.strong>
                  </AnimatePresence>
                </div>
              </div>

              {/* Category preview */}
              <div className="hero-discovery-footer">
                <div className="hero-footer-category">
                  <span className="hero-footer-icon orange">
                    <CalendarDays size={16} />
                  </span>
                  <span>Festivals</span>
                </div>

                <div className="hero-footer-category">
                  <span className="hero-footer-icon navy">
                    <Trophy size={16} />
                  </span>
                  <span>Events</span>
                </div>

                <div className="hero-footer-category">
                  <span className="hero-footer-icon peach">
                    <Music2 size={16} />
                  </span>
                  <span>Experiences</span>
                </div>
              </div>
            </motion.div>

            {/* Floating card 1 */}
            <motion.div
              className="hero-floating-card hero-floating-top"
              animate={{ y: [0, -11, 0] }}
              transition={{
                duration: 4.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <div className="hero-floating-icon orange">
                <CalendarDays size={21} />
              </div>

              <div className="hero-floating-copy">
                <span>EXPLORE</span>
                <strong>Local Festivals</strong>
                <small>Discover what’s around you</small>
              </div>

              <ArrowUpRight size={17} className="hero-floating-arrow" />
            </motion.div>

            {/* Floating card 2 */}
            <motion.div
              className="hero-floating-card hero-floating-bottom"
              animate={{ y: [0, 10, 0] }}
              transition={{
                duration: 5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <div className="hero-floating-icon navy">
                <Sparkles size={21} />
              </div>

              <div className="hero-floating-copy">
                <span>AI POWERED</span>
                <strong>Event Guide</strong>
                <small>Find experiences your way</small>
              </div>
            </motion.div>

            {/* Location card */}
            <motion.div
              className="hero-location-card"
              animate={{ x: [0, 5, 0] }}
              transition={{
                duration: 5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <div className="hero-location-card-icon">
                <Navigation size={19} />
              </div>

              <div>
                <span>YOUR CITY</span>
                <strong>Bengaluru, India</strong>
              </div>

              <div className="hero-location-pulse" />
            </motion.div>

            {/* Decorative icons */}
            <div className="hero-decorative-compass">
              <Globe2 size={25} />
            </div>

            <div className="hero-decorative-sparkle">
              <Sparkles size={20} />
            </div>
          </motion.div>
        </div>

        {/* Category strip */}
        <motion.div
          className="hero-category-strip"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.8 }}
        >
          <div className="hero-category-intro">
            <span>EXPLORE YOUR INTERESTS</span>
            <div />
          </div>

          <div className="hero-category-list">
            {categories.map((category, index) => {
              const Icon = category.icon;

              return (
                <div
                  className="hero-category-item"
                  key={category.name}
                  style={{ "--i": index }}
                >
                  <Icon size={16} />
                  <span>{category.name}</span>
                </div>
              );
            })}
          </div>

          <Link to="/events" className="hero-category-view">
            Explore all
            <ArrowUpRight size={15} />
          </Link>
        </motion.div>
      </section>
    </MotionConfig>
  );
};

export default Hero;