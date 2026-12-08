import { useRef } from "react";
import { useInView } from "framer-motion";
import { Users, GraduationCap, Sparkles, Compass } from "lucide-react";
import "./MeetTheTeam.css";

/* ---------------------------------------------------------------- */
/* DATA                                                             */
/* ---------------------------------------------------------------- */

const teamMembers = [
  { number: "01", name: "Chaitanya N", initials: "CN", tone: "#e5a15d" },
  { number: "02", name: "K Yatish", initials: "KY", tone: "#f2dfc7" },
  { number: "03", name: "Chirag Gundmi Holla", initials: "CG", tone: "#d99653" },
  {
    number: "04",
    name: "Bandarupalli Dharma Teja",
    initials: "DT",
    tone: "#c9b49c",
  },
  { number: "05", name: "Chiranth Manjunath", initials: "CM", tone: "#e9c99e" },
];

const slateRows = [
  { icon: Users, label: "Team members", value: "05" },
  { icon: GraduationCap, label: "Student team", value: "3rd Semester" },
  { icon: Compass, label: "Institute", value: "RNSIT, Bengaluru" },
];

/* ---------------------------------------------------------------- */
/* APERTURE: a lens seen head-on. Used in the background and in the */
/* closing banner; colours come from CSS                            */
/* ---------------------------------------------------------------- */

const Aperture = ({ className }) => (
  <svg
    className={`mt-ap ${className}`}
    viewBox="0 0 400 400"
    aria-hidden="true"
  >
    <circle className="mt-ap-fine" cx="200" cy="200" r="190" />
    <circle className="mt-ap-major" cx="200" cy="200" r="190" />
    <circle className="mt-ap-line" cx="200" cy="200" r="150" />
    <circle className="mt-ap-line" cx="200" cy="200" r="104" />
    <g className="mt-ap-blades">
      <polygon points="200,130 260.6,165 260.6,235 200,270 139.4,235 139.4,165" />
      <path d="M200 130 L266.9 120.3 M260.6 165 L302.4 218.1 M260.6 235 L235.6 297.7 M200 270 L133.2 279.7 M139.4 235 L97.6 181.9 M139.4 165 L164.4 102.3" />
    </g>
    <path
      className="mt-ap-line"
      d="M200 8 V60 M200 340 V392 M8 200 H60 M340 200 H392"
    />
  </svg>
);

/* ---------------------------------------------------------------- */
/* COMPONENT                                                        */
/* ---------------------------------------------------------------- */

const MeetTheTeam = () => {
  const sectionRef = useRef(null);
  const slateRef = useRef(null);
  const filmRef = useRef(null);

  const live = useInView(sectionRef, { amount: 0.05 }); /* loops run only while visible */
  const slateIn = useInView(slateRef, { once: true, amount: 0.6 });
  const filmIn = useInView(filmRef, { once: true, amount: 0.3 });

  return (
    <section
      ref={sectionRef}
      className={`mt-section${live ? " is-live" : ""}`}
      id="meet-the-team"
    >
      {/* BACKGROUND: a lens, and a light leak drifting past it */}
      <div className="mt-bg" aria-hidden="true">
        <div className="mt-leak" />
        <Aperture className="mt-ap-bg" />
      </div>

      <div className="mt-container">
        {/* HEADER + SLATE */}
        <div className="mt-head">
          <div className="mt-head-main">
            <div className="mt-eyebrow">
              <span className="mt-eyebrow-icon">
                <Users size={14} />
              </span>
              The people behind LocalLens
            </div>

            <h2>
              Five people.
              <br />
              <span>One shared vision.</span>
            </h2>

            <p>
              Every idea takes people to bring it to life. Meet the five
              students working together to build LocalLens as a community
              project at RNS Institute of Technology.
            </p>
          </div>

          {/* a film slate: the clapper snaps shut as it arrives */}
          <div
            ref={slateRef}
            className={`mt-slate${slateIn ? " is-in" : ""}`}
          >
            <div className="mt-slate-clap" aria-hidden="true" />
            <div className="mt-slate-body">
              {slateRows.map(({ icon: Icon, label, value }) => (
                <div className="mt-slate-row" key={label}>
                  <span className="mt-slate-icon">
                    <Icon size={17} />
                  </span>
                  <div>
                    <span className="mt-slate-label">{label}</span>
                    <strong>{value}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* THE FILM: five exposures that develop one after another */}
        <div
          ref={filmRef}
          className={`mt-film${filmIn ? " is-in" : ""}`}
        >
          <div className="mt-scroll">
            <div className="mt-reel">
              <div className="mt-perf" aria-hidden="true" />

              <ol className="mt-frames">
                {teamMembers.map((member, index) => (
                  <li
                    className="mt-frame"
                    key={member.number}
                    style={{ "--i": index, "--tone": member.tone }}
                  >
                    <div className="mt-photo">
                      <span className="mt-initials" aria-hidden="true">
                        {member.initials}
                      </span>
                      <span className="mt-focus" aria-hidden="true" />
                      <span className="mt-brackets" aria-hidden="true" />
                      <span className="mt-frame-no" aria-hidden="true">
                        {member.number}
                      </span>
                    </div>

                    <div className="mt-caption">
                      <span className="mt-role">Project team</span>
                      <h3>{member.name}</h3>
                      <p>RNS Institute of Technology</p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-perf" aria-hidden="true" />
            </div>
          </div>
        </div>

        {/* CLOSING */}
        <div className="mt-closing">
          <Aperture className="mt-ap-closing" />

          <div className="mt-closing-icon">
            <Sparkles size={21} />
          </div>

          <div className="mt-closing-text">
            <span>Built together, for our community</span>
            <h3>Different minds. One direction. A shared journey.</h3>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MeetTheTeam;