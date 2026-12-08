import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import {
  Compass,
  Megaphone,
  Users,
  User,
  ArrowUpRight,
  ShieldCheck,
  Building2,
  CalendarDays,
  HeartHandshake,
  CheckCircle2,
  Check,
} from "lucide-react";
import { Link } from "react-router-dom";
import "./Community.css";

/* ---------------------------------------------------------------- */
/* DATA                                                             */
/* ---------------------------------------------------------------- */

const communitySteps = [
  {
    number: "1",
    icon: Compass,
    title: "Discover",
    description:
      "Explore events, festivals and experiences shared by communities across your city.",
    chips: ["Festivals", "Meetups", "Workshops"],
  },
  {
    number: "2",
    icon: Megaphone,
    title: "Contribute",
    description:
      "Are you organising something? Share your event and help more people discover it.",
    chips: ["Share an event", "Reach more people"],
  },
  {
    number: "3",
    icon: Users,
    title: "Connect",
    description:
      "Bring people, clubs, colleges and local communities closer through shared experiences.",
    chips: ["Clubs", "Colleges", "Neighbours"],
  },
];

const avatarColors = [
  "#d39a5b",
  "#bd7957",
  "#9a866e",
  "#e5a15d",
  "#c47b36",
  "#b08968",
  "#d7b48a",
];

/* who shares events */
const sources = [
  { label: "Colleges", icon: Building2, x: 18 },
  { label: "Clubs", icon: Users, x: 50 },
  { label: "Organisers", icon: CalendarDays, x: 82 },
];

/* who finds them */
const crowd = avatarColors.map((c, i) => ({ c, x: 10 + i * (80 / 6) }));

/* background network */
const netNodes = [
  [80, 120], [260, 70], [430, 170], [620, 60], [800, 150], [980, 80],
  [1180, 140], [1360, 70], [150, 330], [360, 400], [1050, 360], [1290, 330],
  [90, 620], [300, 760], [520, 840], [760, 780], [1000, 830], [1220, 700],
  [1380, 820], [640, 500],
];
const netEdges = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [0, 8], [2, 9],
  [8, 9], [5, 10], [6, 11], [10, 11], [8, 12], [12, 13], [13, 14], [14, 15],
  [15, 16], [16, 17], [17, 18], [11, 17], [9, 19], [19, 15], [10, 19],
];
const netPings = [1, 5, 9, 12, 16, 11];

/* ---------------------------------------------------------------- */
/* COMPONENT                                                        */
/* ---------------------------------------------------------------- */

const Community = () => {
  const ref = useRef(null);
  const live = useInView(ref, { amount: 0.1 });

  return (
    <section
      className={`community-section${live ? " is-live" : ""}`}
      id="community"
      ref={ref}
    >
      {/* background: a quiet network of people */}
      <svg
        className="cm-net"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <g className="cm-net-g">
          {netEdges.map(([a, b], i) => (
            <line
              key={i}
              className="cm-net-edge"
              x1={netNodes[a][0]}
              y1={netNodes[a][1]}
              x2={netNodes[b][0]}
              y2={netNodes[b][1]}
            />
          ))}
          {netNodes.map(([x, y], i) => (
            <circle key={i} className="cm-net-node" cx={x} cy={y} r="4" />
          ))}
          {netPings.map((n, i) => (
            <circle
              key={n}
              className="cm-net-ping"
              cx={netNodes[n][0]}
              cy={netNodes[n][1]}
              r="7"
              style={{ "--i": i }}
            />
          ))}
        </g>
      </svg>

      <div className="community-container">
        {/* HEADING */}
        <motion.div
          className="cm-heading"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <div className="cm-eyebrow">
            <HeartHandshake size={16} />
            Built around communities
          </div>

          <h2>
            Great experiences
            <br />
            <span className="cm-mark">
              start with people.
              <motion.i
                className="cm-mark-bar"
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.9, delay: 0.5, ease: "easeOut" }}
              />
            </span>
          </h2>

          <p>
            Every event has a story. Every community has something to share.
            LocalLens brings them together.
          </p>

          <div className="cm-crowd-line">
            <div className="cm-stack">
              {avatarColors.slice(0, 5).map((c, i) => (
                <motion.span
                  key={c}
                  className="cm-stack-av"
                  style={{ background: c, "--i": i }}
                  initial={{ scale: 0, opacity: 0 }}
                  whileInView={{ scale: 1, opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{
                    delay: 0.5 + i * 0.1,
                    type: "spring",
                    stiffness: 320,
                    damping: 16,
                  }}
                >
                  <User size={15} />
                </motion.span>
              ))}
            </div>
            <span>Colleges, clubs and neighbours, all in one place.</span>
          </div>
        </motion.div>

        <div className="cm-main">
          {/* STEPS — a path from discovering to connecting */}
          <div className="cm-steps">
            {communitySteps.map((step, index) => {
              const Icon = step.icon;
              const last = index === communitySteps.length - 1;

              return (
                <motion.div
                  className="cm-row"
                  key={step.title}
                  style={{ "--d": `${index * 3}s` }}
                  initial={{ opacity: 0, x: -25 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.55, delay: index * 0.12 }}
                >
                  <div className="cm-rail">
                    <span className="cm-node">
                      <Icon size={20} />
                    </span>
                    {!last && (
                      <span className="cm-line">
                        <i className="cm-pulse" />
                      </span>
                    )}
                  </div>

                  <article className="cm-step">
                    <span className="cm-step-no">Step {step.number}</span>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                    <ul className="cm-chips">
                      {step.chips.map((chip) => (
                        <li key={chip}>{chip}</li>
                      ))}
                    </ul>
                  </article>
                </motion.div>
              );
            })}
          </div>

          {/* ORGANISER CARD — an event's journey to people */}
          <motion.div
            className="cm-organizer"
            initial={{ opacity: 0, x: 35 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <div className="cm-organizer-glow" />

            <div className="cm-organizer-top">
              <div className="cm-organizer-icon">
                <Megaphone size={22} />
              </div>
              <span>For event organisers</span>
            </div>

            <h3>
              Have something
              <br />
              <span>worth sharing?</span>
            </h3>

            <p>
              Make your event visible to people who are looking for their next
              experience. Colleges, clubs, organisers and local communities
              can all contribute.
            </p>

            <div
              className="cm-flow"
              role="img"
              aria-label="Events from colleges, clubs and organisers pass an admin review, then reach people nearby"
            >
              <svg
                className="cm-flow-lines"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {sources.map((s) => (
                  <line
                    key={s.label}
                    className="cm-line-in"
                    x1={s.x}
                    y1="18"
                    x2="50"
                    y2="38"
                  />
                ))}
                {crowd.map((p, i) => (
                  <line
                    key={i}
                    className="cm-line-out"
                    x1="50"
                    y1="54"
                    x2={p.x}
                    y2="68"
                  />
                ))}
              </svg>

              {sources.map(({ label, icon: SrcIcon, x }) => (
                <div className="cm-src" key={label} style={{ left: `${x}%` }}>
                  <SrcIcon size={14} />
                  {label}
                </div>
              ))}

              {sources.map((s, i) => (
                <span
                  className="cm-token"
                  key={s.label}
                  style={{ "--sx": `${s.x}%`, "--t": `${i * 0.5}s` }}
                >
                  <CalendarDays size={11} />
                </span>
              ))}

              <div className="cm-gate">
                <span className="cm-gate-ring" />
                <ShieldCheck size={22} />
                <span className="cm-gate-ok">
                  <Check size={11} strokeWidth={3} />
                </span>
              </div>
              <span className="cm-gate-label">Admin review</span>

              {crowd.map((p, i) => (
                <span
                  className="cm-person"
                  key={i}
                  style={{ left: `${p.x}%`, "--c": p.c, "--i": i }}
                >
                  <User size={14} />
                </span>
              ))}

              <span className="cm-caption">Found by people near you</span>
            </div>

            <div className="cm-review">
              <div className="cm-review-icon">
                <ShieldCheck size={19} />
              </div>
              <div className="cm-review-text">
                <strong>Reviewed before publishing</strong>
                <span>Submitted events go through an admin review process.</span>
              </div>
              <CheckCircle2 size={18} className="cm-review-check" />
            </div>

            <Link to="/login" className="cm-submit">
              Become a contributor
              <ArrowUpRight size={18} />
            </Link>
          </motion.div>
        </div>

        {/* BOTTOM STRIP */}
        <motion.div
          className="cm-bottom"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="cm-bottom-icon">
            <HeartHandshake size={21} />
          </div>

          <div className="cm-bottom-text">
            <strong>A city becomes more exciting when we share it.</strong>
            <span>Be part of the LocalLens community.</span>
          </div>

          <Link to="/signup" className="cm-bottom-link">
            Join the community
            <ArrowUpRight size={17} />
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

export default Community;