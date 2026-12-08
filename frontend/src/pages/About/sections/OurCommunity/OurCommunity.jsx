import { useRef } from "react";
import { useInView } from "framer-motion";
import {
  GraduationCap,
  Users,
  Building2,
  Megaphone,
  ArrowUpRight,
  Sparkles,
  Compass,
  Send,
  ShieldCheck,
  HeartHandshake,
  CalendarDays,
  Check,
} from "lucide-react";
import { Link } from "react-router-dom";
import "./OurCommunity.css";

/* ---------------------------------------------------------------- */
/* DATA                                                             */
/* ---------------------------------------------------------------- */

/* rot = how far each pinned note hangs off-level */
const communityGroups = [
  {
    key: "students",
    icon: GraduationCap,
    title: "Students",
    description:
      "Discover hackathons, college fests, workshops, competitions and opportunities to explore beyond the classroom.",
    tag: "Explore more",
    rot: -1.6,
  },
  {
    key: "colleges",
    icon: Building2,
    title: "Colleges & Clubs",
    description:
      "Share campus activities, technical events, cultural celebrations and initiatives with a wider audience.",
    tag: "Share campus events",
    rot: 1.2,
  },
  {
    key: "organizers",
    icon: Megaphone,
    title: "Event Organizers",
    description:
      "Help more people discover the events, experiences and activities you put effort into organizing.",
    tag: "Reach more people",
    rot: -0.9,
  },
  {
    key: "local",
    icon: Users,
    title: "Local Communities",
    description:
      "Bring attention to neighbourhood gatherings, festivals, social initiatives and local experiences.",
    tag: "Connect locally",
    rot: 1.7,
  },
];

const contributionSteps = [
  {
    number: "01",
    title: "Share an event",
    description:
      "Organizers and community members can contribute information about upcoming events.",
    icon: Send,
  },
  {
    number: "02",
    title: "Review and verify",
    description:
      "Submitted information goes through an administrative review before publication.",
    icon: ShieldCheck,
  },
  {
    number: "03",
    title: "Discover together",
    description:
      "Once published, event information can help more people discover local experiences.",
    icon: Compass,
  },
];

/* ---------------------------------------------------------------- */
/* COMPONENT                                                        */
/* ---------------------------------------------------------------- */

const OurCommunity = () => {
  const sectionRef = useRef(null);
  const headRef = useRef(null);
  const boardRef = useRef(null);

  const live = useInView(sectionRef, { amount: 0.05 }); /* loops run only while visible */
  const headIn = useInView(headRef, { once: true, amount: 0.6 });
  const boardIn = useInView(boardRef, { once: true, amount: 0.3 });

  return (
    <section
      ref={sectionRef}
      className={`our-community-section${live ? " is-live" : ""}`}
    >
      {/* BACKGROUND: a pegboard under a swaying lamp */}
      <div className="os3-bg" aria-hidden="true">
        <div className="os3-pegs" />
        <div className="os3-lamp" />
      </div>

      <div className="our-community-container">
        {/* HEADER */}
        <div className="os3-head">
          <div className="os3-head-main">
            <div className="community-eyebrow">
              <span className="community-eyebrow-icon">
                <HeartHandshake size={14} />
              </span>
              Built around people
            </div>

            <h2 ref={headRef} className={headIn ? "is-in" : ""}>
              A platform for everyone
              <br />
              <span className="os3-scribble">
                who makes a community.
                <svg viewBox="0 0 400 14" preserveAspectRatio="none">
                  <path d="M3 9 C 60 2, 120 13, 190 7 S 320 4, 397 8" />
                </svg>
              </span>
            </h2>
          </div>

          <p className="os3-head-copy">
            LocalLens brings people and communities closer to the experiences
            happening around them. Because discovering local events is better
            when everyone can contribute.
          </p>
        </div>

        {/* THE BOARD: four groups, pinned and tied together */}
        <div
          ref={boardRef}
          className={`os3-board${boardIn ? " is-in" : ""}`}
        >
          <div className="os3-board-head">
            <span>Who is LocalLens for?</span>
            <div />
          </div>

          <div className="os3-notes">
            <svg
              className="os3-string"
              viewBox="0 0 100 12"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M12.5 5 Q 25 11, 37.5 5 Q 50 11, 62.5 5 Q 75 11, 87.5 5" />
            </svg>

            {communityGroups.map((group, index) => {
              const Icon = group.icon;

              return (
                <article
                  className="os3-note"
                  key={group.key}
                  style={{ "--i": index, "--rot": `${group.rot}deg` }}
                >
                  <span className="os3-pin" aria-hidden="true" />

                  <div className="os3-note-icon">
                    <Icon size={23} />
                  </div>

                  <div className="os3-note-content">
                    <span className="os3-note-tag">{group.tag}</span>
                    <h3>{group.title}</h3>
                    <p>{group.description}</p>
                  </div>

                  <div className="os3-note-foot">
                    <span>Part of the community</span>
                    <ArrowUpRight size={17} />
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* CONTRIBUTION: an event travels through review before it's published */}
        <div className="community-contribution">
          <div className="contribution-header">
            <div>
              <span>Everyone can play a part</span>
              <h3>
                Discover it.
                <br />
                <span>Share it. Experience it.</span>
              </h3>
            </div>

            <div className="contribution-header-icon">
              <HeartHandshake size={32} />
            </div>
          </div>

          <div className="os3-steps">
            <span className="os3-track" aria-hidden="true">
              <span className="os3-token">
                <CalendarDays size={14} />
              </span>
            </span>

            {contributionSteps.map((step, index) => {
              const Icon = step.icon;

              return (
                <div
                  className="os3-step"
                  key={step.number}
                  style={{ "--s": index }}
                >
                  <span className="os3-step-no">{step.number}</span>

                  {index === 1 && (
                    <span className="os3-verified" aria-hidden="true">
                      <Check size={12} />
                      Verified
                    </span>
                  )}

                  <div className="os3-step-icon">
                    <Icon size={20} />
                  </div>

                  <h4>{step.title}</h4>
                  <p>{step.description}</p>
                </div>
              );
            })}
          </div>

          <div className="contribution-review-note">
            <ShieldCheck size={17} />
            <span>
              Community submissions are subject to administrative review before
              being published.
            </span>
          </div>
        </div>

        {/* CTA: one more note, left blank for you */}
        <div className="os3-cta">
          <span className="os3-pin os3-cta-pin" aria-hidden="true" />

          <div className="os3-cta-icon">
            <Sparkles size={22} />
          </div>

          <div className="os3-cta-content">
            <span>Your community. Your experiences.</span>
            <h3>Great communities are built when people share.</h3>
            <p>
              Be part of a growing effort to make local experiences easier to
              discover.
            </p>
          </div>

          <Link to="/signup" className="os3-cta-button">
            Join LocalLens
            <ArrowUpRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default OurCommunity;