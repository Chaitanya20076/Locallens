import { useRef } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  Compass,
  MapPin,
  Sparkles,
  CalendarDays,
  Navigation,
  Users,
  Music2,
  Code2,
  Palette,
  Utensils,
} from "lucide-react";
import { Link } from "react-router-dom";
import "./AboutHero.css";

/* ---------------------------------------------------------------- */
/* DATA                                                             */
/* ---------------------------------------------------------------- */

/* streets drawn across the whole hero; the first two also carry a travelling pulse */
const routes = [
  { d: "M-20 560 C 220 520, 360 420, 560 430 S 900 560, 1100 420 S 1380 300, 1470 330", delay: 0.3, run: "11s" },
  { d: "M-20 200 C 200 260, 420 140, 640 160 S 1000 250, 1180 140 S 1380 60, 1470 90", delay: 0.6, run: "14s" },
  { d: "M300 -20 C 340 160, 520 220, 640 330 S 820 560, 780 720", delay: 0.9 },
  { d: "M980 -20 C 960 180, 1120 300, 1100 420 S 1180 640, 1260 720", delay: 1.2 },
];

/* events the lens discovers, in the order it visits them (see @keyframes ah-lens) */
const pins = [
  { id: "mic", x: 24, y: 26, icon: Music2, label: "Open mic", tone: "orange" },
  { id: "tech", x: 74, y: 34, icon: Code2, label: "Tech fest", tone: "navy" },
  { id: "food", x: 60, y: 74, icon: Utensils, label: "Food trail", tone: "brown" },
  { id: "art", x: 28, y: 68, icon: Palette, label: "Art walk", tone: "orange" },
];

/* ---------------------------------------------------------------- */
/* CITY MAP LAYER                                                   */
/* drawn twice: a muted one, and a lit one revealed only inside the */
/* moving lens (the reveal is a CSS mask, see AboutHero.css)        */
/* ---------------------------------------------------------------- */

const MapLayer = ({ lit }) => (
  <div
    className={`ah-layer ${lit ? "ah-layer-lit" : "ah-layer-base"}`}
    aria-hidden="true"
  >
    <svg
      className="ah-map-svg"
      viewBox="0 0 342 250"
      preserveAspectRatio="xMidYMid slice"
    >
      {/* park + river */}
      <path
        d="M215 150 q30 -22 58 -6 q22 14 4 38 q-30 20 -56 4 q-18 -14 -6 -36z"
        fill="currentColor"
        opacity="0.12"
      />
      <path
        d="M-10 190 C 60 170, 110 215, 180 190 S 300 150, 360 175"
        fill="none"
        stroke="currentColor"
        strokeWidth="9"
        strokeLinecap="round"
        opacity="0.1"
      />
      {/* streets */}
      <path
        d="M0 50H342M0 105H342M0 160H342M0 215H342M70 0V250M140 0V250M215 0V250M280 0V250"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        opacity="0.3"
      />
      {/* arterials */}
      <path
        d="M0 232L342 40M0 28C90 70 190 90 342 130"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.38"
      />
    </svg>

    {pins.map(({ id, x, y, icon: Icon, label, tone }) =>
      lit ? (
        <div
          key={id}
          className={`ah-marker ah-tone-${tone}`}
          style={{ left: `${x}%`, top: `${y}%` }}
        >
          <span className="ah-marker-ring" />
          <span className="ah-marker-icon">
            <Icon size={15} />
          </span>
          <span className="ah-marker-label">{label}</span>
        </div>
      ) : (
        <span
          key={id}
          className="ah-dot"
          style={{ left: `${x}%`, top: `${y}%` }}
        />
      )
    )}
  </div>
);

/* ---------------------------------------------------------------- */
/* COMPONENT                                                        */
/* ---------------------------------------------------------------- */

const AboutHero = () => {
  const visualRef = useRef(null);

  /* gentle parallax: the card tilts toward the cursor, chips drift away (mouse only) */
  const handleMove = (e) => {
    if (e.pointerType !== "mouse" || !visualRef.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    visualRef.current.style.setProperty("--mx", x.toFixed(3));
    visualRef.current.style.setProperty("--my", y.toFixed(3));
  };

  const handleLeave = () => {
    if (!visualRef.current) return;
    visualRef.current.style.setProperty("--mx", "0");
    visualRef.current.style.setProperty("--my", "0");
  };

  return (
    <section
      className="about-hero"
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      {/* BACKGROUND: grid, glows and a street network that draws itself */}
      <div className="ah-grid" aria-hidden="true" />
      <div className="ah-glow ah-glow-one" aria-hidden="true" />
      <div className="ah-glow ah-glow-two" aria-hidden="true" />

      <svg
        className="ah-routes"
        viewBox="0 0 1440 700"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {routes.map((r) => (
          <path
            key={r.d}
            className="ah-route"
            d={r.d}
            pathLength="1"
            style={{ "--delay": `${r.delay}s` }}
          />
        ))}
        {routes
          .filter((r) => r.run)
          .map((r) => (
            <path
              key={`run-${r.d}`}
              className="ah-route-run"
              d={r.d}
              pathLength="1"
              style={{ "--run": r.run }}
            />
          ))}
      </svg>

      <div className="about-hero-container">
        {/* LEFT CONTENT */}
        <div className="about-hero-content">
          <div className="ah-eyebrow ah-fade" style={{ "--t": "0s" }}>
            <span className="ah-eyebrow-icon">
              <Sparkles size={14} />
            </span>
            <span>The story behind LocalLens</span>
          </div>

          <h1>
            <span className="ah-line">
              <span className="ah-rise" style={{ "--l": 0 }}>
                A better way to
              </span>
            </span>
            <span className="ah-line">
              <span className="ah-rise" style={{ "--l": 1 }}>
                experience the
              </span>
            </span>
            <span className="ah-accent-wrap">
              <span className="ah-line ah-accent">
                <span className="ah-rise" style={{ "--l": 2 }}>
                  place we call home.
                </span>
              </span>
              <svg
                className="ah-underline"
                viewBox="0 0 400 14"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M3 9 C 80 2, 160 13, 240 6 S 360 4, 397 8"
                  pathLength="1"
                />
              </svg>
            </span>
          </h1>

          <p
            className="about-hero-description ah-fade"
            style={{ "--t": "0.75s" }}
          >
            We believe every city has stories worth discovering. LocalLens was
            built to bring people closer to the events, festivals and
            experiences happening right around them.
          </p>

          <div className="about-hero-actions ah-fade" style={{ "--t": "0.9s" }}>
            <Link to="/events" className="about-hero-primary">
              <span>Explore LocalLens</span>
              <ArrowUpRight size={18} />
            </Link>

            <a href="#our-story" className="about-hero-secondary">
              Discover our story
              <ArrowDown size={16} />
            </a>
          </div>

          <div className="about-hero-origin ah-fade" style={{ "--t": "1.05s" }}>
            <div className="about-origin-icon">
              <MapPin size={17} />
            </div>

            <div>
              <span>Built with our community</span>
              <strong>RNS Institute of Technology · Bengaluru</strong>
            </div>
          </div>
        </div>

        {/* RIGHT VISUAL: a lens that scans the city and lights up what's on */}
        <div className="ah-visual" ref={visualRef}>
          <div className="ah-orbit ah-orbit-one" aria-hidden="true" />
          <div className="ah-orbit ah-orbit-two" aria-hidden="true" />

          <div className="ah-tilt">
            <div className="ah-card">
              <div className="about-card-top">
                <div className="about-card-brand">
                  <div className="about-card-compass">
                    <Compass size={21} />
                  </div>
                  <span>LocalLens</span>
                </div>

                <span className="about-card-live">
                  <span />
                  Discover
                </span>
              </div>

              <div className="ah-map">
                <MapLayer />
                <MapLayer lit />

                <span className="ah-you" aria-hidden="true" />

                <div className="ah-lens" aria-hidden="true" />
              </div>

              <div className="about-card-bottom">
                <div>
                  <span className="about-card-caption">Your city, closer</span>
                  <strong>Find your next experience.</strong>
                </div>

                <div className="about-card-arrow">
                  <ArrowUpRight size={20} />
                </div>
              </div>
            </div>
          </div>

          <div className="ah-fl ah-fl-event">
            <div className="ah-chip ah-chip-a">
              <div className="ah-chip-icon orange">
                <CalendarDays size={19} />
              </div>
              <div>
                <strong>Local experiences</strong>
                <span>All around you</span>
              </div>
            </div>
          </div>

          <div className="ah-fl ah-fl-ai">
            <div className="ah-chip ah-chip-b">
              <div className="ah-chip-icon navy">
                <Sparkles size={19} />
              </div>
              <div>
                <strong>Powered by AI</strong>
                <span>Discover smarter</span>
              </div>
            </div>
          </div>

          <div className="ah-fl ah-fl-location">
            <div className="ah-pill ah-chip-c">
              <Navigation size={15} />
              <span>Bengaluru, India</span>
            </div>
          </div>

          <div className="ah-fl ah-fl-community">
            <div className="ah-badge">
              <Users size={17} />
              <span>Made for the community</span>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM IDENTITY STRIP */}
      <div className="about-hero-bottom">
        <div className="ah-rail" aria-hidden="true" />
        <div className="about-bottom-inner">
          <span>Student-led initiative</span>
          <i className="about-bottom-line" />
          <span>RNS Institute of Technology</span>
          <i className="about-bottom-line" />
          <span>Starting with Bengaluru</span>
        </div>
      </div>
    </section>
  );
};

export default AboutHero;