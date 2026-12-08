import { useEffect, useRef } from "react";
import {
  motion,
  useInView,
  useScroll,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import {
  Users,
  GraduationCap,
  Lightbulb,
  Code2,
  MapPin,
  ArrowUpRight,
  Compass,
} from "lucide-react";
import "./OurStory.css";

/* ---------------------------------------------------------------- */
/* DATA                                                             */
/* ---------------------------------------------------------------- */

const milestones = [
  {
    number: "01",
    icon: Lightbulb,
    title: "An idea worth exploring",
    description:
      "We noticed how difficult it could be to discover events, festivals and opportunities happening around our communities.",
  },
  {
    number: "02",
    icon: Users,
    title: "Five minds, one direction",
    description:
      "What began as an idea became a collaborative effort by five students who wanted to build something meaningful for their community.",
  },
  {
    number: "03",
    icon: Code2,
    title: "Turning an idea into reality",
    description:
      "We started shaping LocalLens into a platform that brings local experiences and event information closer to the people looking for them.",
  },
];

const teamMembers = [
  "Chaitanya N",
  "K Yatish",
  "Chirag Gundmi Holla",
  "Bandarupalli Dharma Teja",
  "Chiranth Manjunath",
];

/* a faint city: ring roads, arterials and cross streets */
const streetPaths = [
  "M720 90 C 1120 90 1400 380 1400 760 S 1120 1420 720 1420 S 40 1140 40 760 S 320 90 720 90 Z",
  "M720 300 C 980 300 1180 500 1180 760 S 980 1220 720 1220 S 260 1020 260 760 S 460 300 720 300 Z",
  "M720 520 C 820 520 900 620 900 760 S 820 1000 720 1000 S 540 900 540 760 S 620 520 720 520 Z",
  "M720 90 V520 M720 1000 V1420 M40 760 H540 M900 760 H1400",
  "M180 240 L520 520 M1260 240 L920 520 M180 1280 L520 1000 M1260 1280 L920 1000",
  "M0 420 C 240 400 380 470 520 520 M1440 420 C 1200 400 1060 470 920 520",
  "M0 1100 C 240 1120 380 1050 520 1000 M1440 1100 C 1200 1120 1060 1050 920 1000",
  "M300 600 L440 640 M1140 600 L1000 640 M300 920 L440 880 M1140 920 L1000 880",
  "M560 340 L600 420 M880 340 L840 420 M560 1180 L600 1100 M880 1180 L840 1100",
];

/* the spots the lens "discovers" */
const venues = [
  [720, 90],
  [1400, 760],
  [720, 1420],
  [40, 760],
  [180, 240],
  [1260, 240],
  [180, 1280],
  [1260, 1280],
  [720, 300],
  [260, 760],
  [1180, 760],
  [520, 520],
  [920, 1000],
];

/* five pins around the RNSIT pin: one per student */
const lensPins = [
  { x: 96, y: 112 },
  { x: 226, y: 106 },
  { x: 240, y: 204 },
  { x: 166, y: 246 },
  { x: 88, y: 198 },
];

const initialsOf = (name) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

/* ---------------------------------------------------------------- */
/* STREETS: drawn twice. A quiet base, and an amber copy that only  */
/* shows under the "lens" that follows the cursor                   */
/* ---------------------------------------------------------------- */

const Streets = ({ lit }) => (
  <svg
    className="os-streets"
    viewBox="0 0 1440 1500"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <g className="os-roads">
      {streetPaths.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
    {lit &&
      venues.map(([cx, cy], i) => (
        <g
          key={`${cx}-${cy}`}
          className="os-venue"
          style={{ "--d": `${(i % 6) * 0.45}s` }}
        >
          <circle className="os-venue-ring" cx={cx} cy={cy} r="4" />
          <circle className="os-venue-dot" cx={cx} cy={cy} r="3.2" />
        </g>
      ))}
  </svg>
);

/* ---------------------------------------------------------------- */
/* CHAPTER                                                          */
/* the content "locks focus" as you reach it; the rail between      */
/* chapters fills with scroll and a small marker travels along it   */
/* ---------------------------------------------------------------- */

const Chapter = ({ item, last }) => {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const on = useInView(ref, { once: true, margin: "0px 0px -35% 0px" });
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 62%", "end 62%"],
  });
  const dotTop = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);
  const dotOpacity = useTransform(
    scrollYProgress,
    [0, 0.05, 0.95, 1],
    [0, 1, 1, 0]
  );
  const Icon = item.icon;

  return (
    <div ref={ref} className={`os-chapter${on ? " is-on" : ""}`}>
      <div className="os-marker-wrap">
        <span className="os-marker">
          <Icon size={18} />
        </span>
      </div>

      <div className="os-chapter-content">
        <span className="os-chapter-number">Chapter {item.number}</span>
        <h3>{item.title}</h3>
        <p>{item.description}</p>
      </div>

      {!last && (
        <span className="os-rail" aria-hidden="true">
          <span className="os-rail-bg" />
          <motion.span
            className="os-fill"
            style={{ scaleY: reduce ? 1 : scrollYProgress }}
          />
          {!reduce && (
            <motion.span
              className="os-rail-dot"
              style={{ top: dotTop, opacity: dotOpacity }}
            />
          )}
        </span>
      )}
    </div>
  );
};

/* ---------------------------------------------------------------- */
/* COMPONENT                                                        */
/* ---------------------------------------------------------------- */

const OurStory = () => {
  const ref = useRef(null);
  const headRef = useRef(null);
  const lensRef = useRef(null);
  const crewRef = useRef(null);
  const bgRef = useRef(null);
  const reduce = useReducedMotion();

  const live = useInView(ref, { amount: 0.05 }); /* loops run only while visible */
  const drawn = useInView(headRef, { amount: 0.6, once: true });
  const lensIn = useInView(lensRef, { once: true, amount: 0.35 });
  const crewIn = useInView(crewRef, { once: true, amount: 0.4 });

  /* THE LENS
     An amber copy of the city street map is revealed under the cursor.
     Without a pointer (touch, or the mouse is still) it drifts on its own. */
  useEffect(() => {
    const section = ref.current;
    const bg = bgRef.current;
    if (!section || !bg) return undefined;

    if (reduce) {
      bg.style.setProperty("--lx", "78%");
      bg.style.setProperty("--ly", "22%");
      return undefined;
    }
    if (!live) return undefined;

    let raf = 0;
    let lastMove = -1e9;
    const first = section.getBoundingClientRect();
    let x = first.width * 0.7;
    let y = first.height * 0.25;
    let tx = x;
    let ty = y;

    const onMove = (e) => {
      const r = section.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      lastMove = performance.now();
    };

    const tick = (t) => {
      const w = section.offsetWidth;
      const h = section.offsetHeight;
      if (t - lastMove > 2400) {
        tx = w * (0.5 + 0.36 * Math.sin(t * 0.00023));
        ty = h * (0.5 + 0.34 * Math.sin(t * 0.00031 + 1.3));
      }
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      bg.style.setProperty("--lx", `${x.toFixed(1)}px`);
      bg.style.setProperty("--ly", `${y.toFixed(1)}px`);
      raf = requestAnimationFrame(tick);
    };

    section.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      section.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [live, reduce]);

  /* headline "pulls focus" once, like a lens finding its subject */
  const pull = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, filter: "blur(14px)", y: 10 },
          whileInView: { opacity: 1, filter: "blur(0px)", y: 0 },
          viewport: { once: true, amount: 0.6 },
          transition: { duration: 1.2, delay, ease: [0.2, 0.7, 0.2, 1] },
        };

  return (
    <section
      ref={ref}
      className={`our-story-section${live ? " is-live" : ""}`}
    >
      {/* BACKGROUND: a quiet city map + the lens that lights it up */}
      <div className="os-bg" aria-hidden="true">
        <div className="os-map-base">
          <Streets />
        </div>
        <div ref={bgRef} className="os-lens-bg">
          <div className="os-lens-glow" />
          <div className="os-lens-lit">
            <Streets lit />
          </div>
        </div>
      </div>

      <div className="our-story-container">
        {/* HEADER */}
        <div className="os-head">
          <div className="os-head-main">
            <div className="our-story-eyebrow">
              <span className="our-story-eyebrow-icon">
                <Compass size={14} />
              </span>
              The people and the purpose
            </div>

            <h2 ref={headRef}>
              <motion.span className="os-h-line" {...pull(0)}>
                Not just an idea.
              </motion.span>
              <motion.span className="os-h-line os-h-line-2" {...pull(0.28)}>
                A journey we&apos;re building together.
              </motion.span>
            </h2>
          </div>

          <div className="os-head-side">
            {/* a small route that walks to a pin */}
            <div
              className={`os-route${drawn ? " is-in" : ""}`}
              aria-hidden="true"
            >
              <svg viewBox="0 0 220 44">
                <path
                  className="os-route-line"
                  d="M4 32 C 40 6, 72 42, 112 22 S 172 6, 204 24"
                />
                <circle className="os-route-ring" cx="204" cy="24" r="5" />
                <circle className="os-route-pin" cx="204" cy="24" r="5" />
              </svg>
            </div>

            <p>
              LocalLens is a student-led community project born from a simple
              thought: discovering what&apos;s happening around us should be
              easier for everyone.
            </p>
          </div>
        </div>

        {/* STORY LAYOUT */}
        <div className="our-story-layout">
          {/* LEFT: THE LENS */}
          <div className="our-story-origin-card">
            <div className="origin-card-top">
              <div className="origin-compass">
                <Compass size={29} />
              </div>
              <span>Our beginning</span>
            </div>

            {/* a viewfinder: one pin for RNSIT, five more arrive around it */}
            <div
              ref={lensRef}
              className={`os-lens${lensIn ? " is-in" : ""}`}
              aria-hidden="true"
            >
              <span className="os-corner os-corner-tl" />
              <span className="os-corner os-corner-tr" />
              <span className="os-corner os-corner-bl" />
              <span className="os-corner os-corner-br" />

              <div className="os-lens-map">
                <svg viewBox="0 0 236 236" preserveAspectRatio="xMidYMid slice">
                  <path d="M0 150 C 60 120, 100 160, 140 110 S 200 70, 236 80" />
                  <path d="M40 0 C 60 60, 50 120, 90 170 S 110 220, 100 236" />
                  <path d="M190 0 C 170 50, 190 100, 150 140 S 170 200, 200 236" />
                  <path d="M0 70 C 70 60, 160 100, 236 70" />
                  <path d="M0 190 C 80 170, 150 205, 236 175" />
                  <path d="M60 40 L 120 60 M170 150 L 215 130 M20 120 L 70 105" />
                </svg>
              </div>

              <svg className="os-lens-svg" viewBox="0 0 320 320">
                <circle className="os-bezel-fine" cx="160" cy="160" r="148" />
                <circle className="os-bezel-major" cx="160" cy="160" r="148" />
                <circle className="os-lens-edge" cx="160" cy="160" r="126" />
                <path className="os-index" d="M160 36 l-5 -9 h10 z" />

                <g className="os-lens-links">
                  {lensPins.map((p, i) => (
                    <line
                      key={`l-${i}`}
                      x1="160"
                      y1="160"
                      x2={p.x}
                      y2={p.y}
                      style={{ "--i": i }}
                    />
                  ))}
                </g>

                {lensPins.map((p, i) => (
                  <g key={`p-${i}`} className="os-lens-pin" style={{ "--i": i }}>
                    <circle className="os-lens-pin-ring" cx={p.x} cy={p.y} r="4.5" />
                    <circle className="os-lens-pin-dot" cx={p.x} cy={p.y} r="4.5" />
                  </g>
                ))}
              </svg>

              <div className="os-lens-core">
                <span className="os-lens-ripple" />
                <span className="os-lens-ripple os-lens-ripple-2" />
                <span className="os-lens-core-dot">
                  <MapPin size={18} />
                </span>
              </div>
            </div>

            <div className="origin-card-main">
              <span className="origin-small-label">Built at</span>

              <h3>
                RNS Institute
                <br />
                of Technology.
              </h3>

              <p>
                A community project shaped by curiosity, collaboration and the
                desire to make local experiences easier to discover.
              </p>
            </div>

            <div className="origin-card-location">
              <MapPin size={17} />
              <div>
                <strong>Bengaluru, India</strong>
                <span>Where our journey begins</span>
              </div>
            </div>

            <div className="origin-card-watermark" aria-hidden="true">
              LL
            </div>
          </div>

          {/* RIGHT: THE JOURNEY */}
          <div className="our-story-timeline">
            {milestones.map((item, i) => (
              <Chapter
                key={item.number}
                item={item}
                last={i === milestones.length - 1}
              />
            ))}
          </div>
        </div>

        {/* TEAM: five pins dropped on one route */}
        <div ref={crewRef} className={`os-crew${crewIn ? " is-in" : ""}`}>
          <div className="os-crew-icon">
            <Users size={24} />
          </div>

          <div className="os-crew-text">
            <span className="os-crew-eyebrow">The team behind the idea</span>
            <h3>Five students. One shared vision.</h3>
            <p>
              A team of five students from the 3rd semester, working together
              to bring LocalLens to life.
            </p>
            <a href="#meet-the-team" className="os-crew-link">
              Meet the team
              <ArrowUpRight size={18} />
            </a>
          </div>

          <div className="os-crew-pins-wrap">
            <span className="os-crew-route" aria-hidden="true">
              <svg viewBox="0 0 100 12" preserveAspectRatio="none">
                <path d="M0 6 C 12 0, 22 12, 34 6 S 56 0, 68 6 S 90 12, 100 6" />
              </svg>
            </span>

            <ul className="os-crew-pins">
              {teamMembers.map((member, index) => (
                <li
                  className="os-crew-pin"
                  key={member}
                  style={{ "--i": index }}
                >
                  <span className="os-crew-ground" aria-hidden="true" />
                  <span className="os-crew-pin-lift">
                    <span className="os-crew-pin-head" aria-hidden="true">
                      <span>{initialsOf(member)}</span>
                    </span>
                  </span>
                  <span className="os-crew-name">{member}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* FOOTNOTE */}
        <div className="our-story-footnote">
          <GraduationCap size={17} />
          <span>
            A community project from RNS Institute of Technology, Bengaluru.
          </span>
        </div>
      </div>
    </section>
  );
};

export default OurStory;