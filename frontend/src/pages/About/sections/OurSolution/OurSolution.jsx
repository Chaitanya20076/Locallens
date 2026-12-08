import { useRef } from "react";
import { useInView } from "framer-motion";
import {
  MapPin,
  Sparkles,
  CalendarDays,
  Users,
  Globe2,
  ArrowUpRight,
  Compass,
  Trophy,
  Ticket,
} from "lucide-react";
import { Link } from "react-router-dom";
import "./OurSolution.css";

/* ---------------------------------------------------------------- */
/* DATA                                                             */
/* ---------------------------------------------------------------- */

const capabilities = [
  {
    number: "01",
    icon: MapPin,
    title: "Discover what's nearby",
    description:
      "Find events, festivals, competitions and experiences happening around your location.",
    tag: "Location-based discovery",
    className: "solution-location",
  },
  {
    number: "02",
    icon: Sparkles,
    title: "Explore with AI",
    description:
      "Get assistance discovering events and finding useful information through an AI-powered experience.",
    tag: "AI-powered assistance",
    className: "solution-ai",
  },
  {
    number: "03",
    icon: CalendarDays,
    title: "Find the details that matter",
    description:
      "Explore event dates, venues, descriptions, registration information and relevant links.",
    tag: "Event information",
    className: "solution-details",
  },
  {
    number: "04",
    icon: Users,
    title: "Bring communities together",
    description:
      "Help colleges, clubs, organizers and local communities share their events with more people.",
    tag: "Community contribution",
    className: "solution-community",
  },
];

/* everything happening around you: each one drifts in toward LocalLens.
   a = approach angle, r = starting distance. Arrivals are 1.5s apart. */
const converging = [
  { label: "Festivals", icon: Sparkles, a: -32, r: 190 },
  { label: "Competitions", icon: Trophy, a: 28, r: 172 },
  { label: "Events", icon: CalendarDays, a: 84, r: 186 },
  { label: "Experiences", icon: Ticket, a: 150, r: 176 },
  { label: "Opportunities", icon: Compass, a: 206, r: 194 },
  { label: "Communities", icon: Users, a: 264, r: 182 },
];

/* ---------------------------------------------------------------- */
/* COMPONENT                                                        */
/* ---------------------------------------------------------------- */

const OurSolution = () => {
  const sectionRef = useRef(null);
  const headRef = useRef(null);
  const capsRef = useRef(null);

  const live = useInView(sectionRef, { amount: 0.05 }); /* loops run only while visible */
  const headIn = useInView(headRef, { once: true, amount: 0.6 });
  const capsIn = useInView(capsRef, { once: true, amount: 0.25 });

  return (
    <section
      ref={sectionRef}
      className={`our-solution-section${live ? " is-live" : ""}`}
    >
      {/* BACKGROUND: signals broadcast outward, like events being shared */}
      <div className="os2-bg" aria-hidden="true">
        <div className="os2-glow" />
        <div className="os2-ripples">
          <span className="os2-ripple" style={{ "--n": 0 }} />
          <span className="os2-ripple" style={{ "--n": 1 }} />
          <span className="os2-ripple" style={{ "--n": 2 }} />
        </div>
      </div>

      <div className="our-solution-container">
        {/* HEADER */}
        <div className="os2-head">
          <div className="os2-head-main">
            <div className="solution-eyebrow">
              <span className="solution-eyebrow-icon">
                <Compass size={14} />
              </span>
              Introducing our solution
            </div>

            <h2 ref={headRef} className={headIn ? "is-in" : ""}>
              Everything happening around you.
              <br />
              <span className="os2-mark">One place to discover it.</span>
            </h2>
          </div>

          <p className="os2-head-copy">
            LocalLens brings event discovery and community information
            together, helping people explore the experiences their city has to
            offer.
          </p>
        </div>

        {/* SHOWCASE: events converge on the LocalLens core */}
        <div className="solution-showcase">
          <div className="solution-showcase-inner">
            <span className="solution-showcase-label">
              Your local discovery companion
            </span>

            <h3>
              Meet <span>LocalLens.</span>
            </h3>

            <p>
              Discover experiences. Explore opportunities. Stay connected with
              your community.
            </p>

            <div className="solution-showcase-pills">
              <div>
                <MapPin size={13} />
                Nearby
              </div>
              <div>
                <Sparkles size={13} />
                AI assisted
              </div>
              <div>
                <Users size={13} />
                Community
              </div>
            </div>

            <Link to="/events" className="solution-showcase-link">
              Explore the platform
              <ArrowUpRight size={17} />
            </Link>
          </div>

          <div className="os2-stage" aria-hidden="true">
            {converging.map((c) => (
              <span
                key={`s-${c.label}`}
                className="os2-spoke"
                style={{ "--a": `${c.a}deg`, "--rr": c.r }}
              />
            ))}

            {converging.map((c, i) => {
              const Icon = c.icon;
              return (
                <span
                  key={c.label}
                  className="os2-chip"
                  style={{
                    "--a": `${c.a}deg`,
                    "--rr": c.r,
                    "--d": `${i * 1.5}s`,
                  }}
                >
                  <Icon size={13} />
                  {c.label}
                </span>
              );
            })}

            <div className="os2-core">
              <span className="os2-core-ring" />
              <span className="os2-core-mark">
                <Compass size={34} />
              </span>
            </div>
          </div>
        </div>

        {/* CAPABILITIES: each one a ticket, printed in one after another */}
        <div className="os2-caps-heading">
          <span>What makes it possible</span>
          <div />
        </div>

        <div
          ref={capsRef}
          className={`os2-tickets${capsIn ? " is-in" : ""}`}
        >
          {capabilities.map((item, index) => {
            const Icon = item.icon;

            return (
              <article
                className={`os2-ticket ${item.className}`}
                key={item.number}
                style={{ "--i": index }}
              >
                <div className="os2-ticket-main">
                  <div className="os2-ticket-top">
                    <div className="os2-ticket-icon">
                      <Icon size={22} />
                    </div>
                    <span className="os2-ticket-no">No. {item.number}</span>
                  </div>

                  <div className="os2-ticket-content">
                    <span className="os2-ticket-tag">{item.tag}</span>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>
                </div>

                <div className="os2-ticket-stub">
                  <span>Discover more</span>
                  <ArrowUpRight size={17} />
                </div>
              </article>
            );
          })}
        </div>

        {/* BOTTOM MESSAGE */}
        <div className="solution-bottom-message">
          <div className="solution-bottom-icon">
            <Globe2 size={19} />
          </div>

          <p>
            Starting with Bengaluru, built with the ambition to connect
            communities through local experiences.
          </p>
        </div>
      </div>
    </section>
  );
};

export default OurSolution;