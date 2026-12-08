import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Palette,
  Code2,
  GraduationCap,
  Music2,
  Users,
  Sparkles,
  MapPin,
} from "lucide-react";
import { Link } from "react-router-dom";
import "./CategoriesShowcase.css";

const AUTOPLAY_MS = 7000;

const categories = [
  {
    id: "culture",
    number: "01",
    title: "Culture & Festivals",
    description:
      "Discover traditions, local celebrations, art exhibitions and cultural experiences.",
    chips: ["Art exhibitions", "Local festivals", "Heritage walks"],
    icon: Palette,
  },
  {
    id: "technology",
    number: "02",
    title: "Tech & Hackathons",
    description:
      "Find hackathons, developer meetups, tech conferences and innovation challenges.",
    chips: ["Hackathons", "Dev meetups", "Conferences"],
    icon: Code2,
  },
  {
    id: "education",
    number: "03",
    title: "Learning & Workshops",
    description:
      "Explore workshops, seminars, bootcamps and opportunities to learn something new.",
    chips: ["Workshops", "Seminars", "Bootcamps"],
    icon: GraduationCap,
  },
  {
    id: "entertainment",
    number: "04",
    title: "Music & Entertainment",
    description:
      "Experience live music, performances, comedy shows and unforgettable nights.",
    chips: ["Live music", "Comedy nights", "Stage shows"],
    icon: Music2,
  },
  {
    id: "community",
    number: "05",
    title: "Community & Social",
    description:
      "Connect through volunteering, networking, social initiatives and local gatherings.",
    chips: ["Volunteering", "Networking", "Local meetups"],
    icon: Users,
  },
];

/* ---------------------------------------------------------------- */
/* ARTWORK                                                          */
/* ---------------------------------------------------------------- */

const lanterns = [
  { x: "11%", len: 46, d: "-0.4s" },
  { x: "26%", len: 82, d: "-1.5s" },
  { x: "74%", len: 66, d: "-0.9s" },
  { x: "89%", len: 38, d: "-2.1s" },
];

const CultureArt = () => (
  <>
    <div className="cu-rays" />
    <div className="cu-ring cu-ring-1" />
    <div className="cu-ring cu-ring-2" />
    <div className="cu-ring cu-ring-3" />
    <div className="cu-sun" />
    <div className="cu-arch">
      <div className="cu-arch-inner" />
    </div>
    {lanterns.map((l, i) => (
      <div
        key={i}
        className="cu-lantern"
        style={{ "--x": l.x, "--len": `${l.len}px`, "--d": l.d }}
      />
    ))}
    <Sparkles className="cu-spark cu-spark-1" size={22} />
    <Sparkles className="cu-spark cu-spark-2" size={16} />
  </>
);

const TechArt = () => (
  <>
    <div className="te-grid" />
    <div className="te-scan" />
    <div className="te-orbit te-orbit-1">
      <div className="te-spin">
        <span className="te-node" />
      </div>
    </div>
    <div className="te-orbit te-orbit-2">
      <div className="te-spin">
        <span className="te-node" />
      </div>
    </div>
    <div className="te-core">
      <Code2 size={42} />
    </div>
    <span className="te-chip te-chip-1">{"</>"}</span>
    <span className="te-chip te-chip-2">{"{ }"}</span>
    <span className="te-chip te-chip-3">git push</span>
  </>
);

const EducationArt = () => (
  <>
    <div className="ed-paper" />
    <div className="ed-book ed-book-1" />
    <div className="ed-book ed-book-2" />
    <div className="ed-book ed-book-3" />
    <div className="ed-cap">
      <GraduationCap size={56} />
    </div>
    <Sparkles className="ed-star ed-star-1" size={22} />
    <Sparkles className="ed-star ed-star-2" size={15} />
  </>
);

const EQ_BARS = Array.from({ length: 13 });

const MusicArt = () => (
  <>
    <div className="mu-disc">
      <div className="mu-label" />
    </div>
    <div className="mu-arm" />
    <div className="mu-note mu-note-1">♪</div>
    <div className="mu-note mu-note-2">♫</div>
    <div className="mu-note mu-note-3">♪</div>
    <div className="mu-eq">
      {EQ_BARS.map((_, i) => (
        <span
          key={i}
          style={{
            "--d": `${-i * 0.13}s`,
            "--s": (0.3 + ((i * 37) % 60) / 100).toFixed(2),
          }}
        />
      ))}
    </div>
  </>
);

const CommunityArt = () => (
  <>
    <div className="co-ripple co-ripple-1" />
    <div className="co-ripple co-ripple-2" />
    <div className="co-ripple co-ripple-3" />
    <div className="co-heart">
      <Users size={26} />
    </div>
    <div className="co-person co-person-1" />
    <div className="co-person co-person-2" />
    <div className="co-person co-person-3" />
    <div className="co-person co-person-4" />
  </>
);

const artMap = {
  culture: CultureArt,
  technology: TechArt,
  education: EducationArt,
  entertainment: MusicArt,
  community: CommunityArt,
};

/* ---------------------------------------------------------------- */
/* BACKGROUND                                                       */
/* ---------------------------------------------------------------- */

const SectionBackground = () => (
  <div className="cs-bg" aria-hidden="true">
    <div className="cs-orb cs-orb-orange" />
    <div className="cs-orb cs-orb-navy" />
    <div className="cs-grid" />
    <div className="cs-grid cs-grid-hot" />

    <svg
      className="cs-route"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
    >
      <path
        className="cs-route-line"
        d="M-20 760 C 200 650, 340 840, 570 720 S 900 560, 1110 670 S 1380 540, 1470 430"
      />
      {[
        [330, 760],
        [840, 636],
        [1270, 585],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle className="cs-pin-ring" style={{ "--i": i }} r="10" />
          <circle className="cs-pin" r="4.5" />
        </g>
      ))}
    </svg>
  </div>
);

/* ---------------------------------------------------------------- */
/* COMPONENT                                                        */
/* ---------------------------------------------------------------- */

const CategoriesShowcase = () => {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [stacked, setStacked] = useState(false);

  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const hoverTimer = useRef(null);
  const raf = useRef(0);

  const reduceMotion = useReducedMotion();
  const inView = useInView(stageRef, { amount: 0.35 });

  /* layout mode */
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 980px)");
    const update = () => setStacked(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  /* gentle autoplay (desktop only, pauses on hover/focus) */
  useEffect(() => {
    if (!inView || paused || reduceMotion || stacked) return undefined;
    const t = setTimeout(
      () => setActive((a) => (a + 1) % categories.length),
      AUTOPLAY_MS
    );
    return () => clearTimeout(t);
  }, [active, inView, paused, reduceMotion, stacked]);

  useEffect(
    () => () => {
      clearTimeout(hoverTimer.current);
      cancelAnimationFrame(raf.current);
    },
    []
  );

  /* cursor spotlight on the background */
  const handleMove = useCallback((e) => {
    const el = sectionRef.current;
    if (!el) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${clientX - r.left}px`);
      el.style.setProperty("--my", `${clientY - r.top}px`);
    });
  }, []);

  /* hover with a little intent delay so panels don't flicker */
  const handleEnter = (i, e) => {
    if (stacked || e.pointerType !== "mouse") return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setActive(i), 110);
  };
  const cancelHover = () => clearTimeout(hoverTimer.current);

  return (
    <section
      className="categories-section cs-section"
      id="categories"
      ref={sectionRef}
      onPointerMove={handleMove}
    >
      <SectionBackground />

      <div className="categories-container">
        {/* HEADING */}
        <motion.div
          className="cs-heading"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <div className="cs-live">
            <span className="cs-live-dot" />
            Something for everyone
          </div>

          <div className="cs-heading-row">
            <div>
              <h2>
                Find your kind
                <br />
                of{" "}
                <span className="cs-em">
                  experience.
                  <svg
                    className="cs-em-line"
                    viewBox="0 0 300 16"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <motion.path
                      d="M3 11 C 60 2, 110 15, 160 7 S 255 3, 297 9"
                      initial={{ pathLength: 0 }}
                      whileInView={{ pathLength: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, delay: 0.5, ease: "easeOut" }}
                    />
                  </svg>
                </span>
              </h2>
              <p>
                From cultural celebrations to exciting tech challenges,
                there&apos;s always something happening around you.
              </p>
            </div>

            <Link to="/events" className="cs-explore">
              Explore all events
              <ArrowUpRight size={18} />
            </Link>
          </div>
        </motion.div>

        {/* STAGE */}
        <div
          className="cs-stage"
          ref={stageRef}
          onPointerEnter={() => setPaused(true)}
          onPointerLeave={() => {
            setPaused(false);
            cancelHover();
          }}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={() => setPaused(false)}
        >
          {categories.map((cat, i) => {
            const Icon = cat.icon;
            const Art = artMap[cat.id];
            const isActive = i === active;

            return (
              <motion.article
                key={cat.id}
                className={`cs-panel cs-c-${cat.id}${isActive ? " is-active" : ""}`}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.6, delay: i * 0.08 }}
                onPointerEnter={(e) => handleEnter(i, e)}
                onPointerLeave={cancelHover}
              >
                {/* collapsed state */}
                <button
                  type="button"
                  className="cs-tab"
                  aria-expanded={isActive}
                  aria-controls={`cs-body-${cat.id}`}
                  tabIndex={isActive ? -1 : 0}
                  onClick={() => setActive(i)}
                  onFocus={() => setActive(i)}
                >
                  <span className="cs-icon">
                    <Icon size={19} />
                  </span>
                  <span className="cs-tab-label">{cat.title}</span>
                  <span className="cs-tab-num">{cat.number}</span>
                </button>

                {/* expanded state */}
                <div
                  className="cs-body"
                  id={`cs-body-${cat.id}`}
                  role="region"
                  aria-label={cat.title}
                >
                  <div className="cs-art">
                    <Art />
                  </div>

                  <div className="cs-copy">
                    <div className="cs-copy-top">
                      <span className="cs-icon">
                        <Icon size={19} />
                      </span>
                      <span className="cs-count">
                        {cat.number} / {String(categories.length).padStart(2, "0")}
                      </span>
                    </div>

                    <h3>{cat.title}</h3>
                    <p>{cat.description}</p>

                    <ul className="cs-chips">
                      {cat.chips.map((chip) => (
                        <li key={chip}>{chip}</li>
                      ))}
                    </ul>

                    <Link
                      to="/events"
                      className="cs-cta"
                      aria-label={`Explore ${cat.title} events`}
                    >
                      Explore category
                      <ArrowUpRight size={17} />
                    </Link>
                  </div>
                </div>

                {isActive && !paused && !reduceMotion && !stacked && (
                  <span
                    key={`${cat.id}-${paused}`}
                    className="cs-progress"
                    style={{ animationDuration: `${AUTOPLAY_MS}ms` }}
                  />
                )}
              </motion.article>
            );
          })}
        </div>

        {/* BOTTOM NOTE */}
        <motion.div
          className="cs-note"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="cs-note-icon">
            <MapPin size={18} />
          </div>
          <p>
            <strong>Your city is full of possibilities.</strong>{" "}
            There&apos;s always something new to discover.
          </p>
          <Link to="/events">
            Start exploring <ArrowUpRight size={16} />
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

export default CategoriesShowcase;