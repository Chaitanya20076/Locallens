import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Code2,
  Layers3,
  BrainCircuit,
  Cloud,
  Database,
  ShieldCheck,
  Search,
  Sparkles,
  Workflow,
  Globe2,
} from "lucide-react";
import "./Tech.css";

const technologyGroups = [
  {
    id: "frontend",
    title: "Frontend",
    description: "The interface and experience behind LocalLens.",
    icon: Code2,
    technologies: [
      { name: "React", category: "UI library", logo: "react", color: "#61DAFB", description: "Component-based user interfaces." },
      { name: "Vite", category: "Build tool", logo: "vite", color: "#646CFF", description: "Fast development and production builds." },
      { name: "JavaScript", category: "Language", logo: "javascript", color: "#B59B00", description: "Application logic and interactivity." },
      { name: "Tailwind CSS", category: "Styling", logo: "tailwindcss", color: "#06B6D4", description: "Responsive utility-first styling." },
      { name: "Framer Motion", category: "Animation", logo: "framer", color: "#0055FF", description: "Smooth interface animations and transitions." },
      { name: "Lucide", category: "Icons", logo: "lucide", color: "#F36B3B", description: "Consistent icons throughout the interface." },
    ],
  },
  {
    id: "backend",
    title: "Backend & APIs",
    description: "The services that power the platform.",
    icon: Layers3,
    technologies: [
      { name: "Node.js", category: "Runtime", logo: "nodedotjs", color: "#5FA04E", description: "Server-side JavaScript runtime." },
      { name: "Express", category: "Backend framework", logo: "express", color: "#202943", description: "API routes and backend middleware." },
      { name: "REST APIs", category: "Architecture", icon: Globe2, color: "#D88745", description: "Communication between the frontend and backend." },
    ],
  },
  {
    id: "ai",
    title: "AI & Intelligence",
    description: "AI-assisted discovery, matching and verification.",
    icon: BrainCircuit,
    technologies: [
      { name: "Sarvam AI", category: "AI platform", logo: "sarvam", color: "#F28C45", description: "AI-powered conversations and intelligent workflows." },
      { name: "Tavily", category: "Web research", logo: "tavily", color: "#5B9B78", description: "Web search and supporting information retrieval." },
      { name: "Scrappa", category: "Data extraction", logo: "scrappa", color: "#D88745", description: "Supporting data collection workflows." },
      { name: "Brabble", category: "Integration", logo: "brabble", color: "#9B8AFB", description: "An integrated service used in the platform." },
    ],
  },
  {
    id: "data",
    title: "Database & Authentication",
    description: "Secure identity and persistent application data.",
    icon: Database,
    technologies: [
      { name: "Firebase", category: "Backend platform", logo: "firebase", color: "#FFCA28", description: "Authentication and application infrastructure." },
      { name: "Cloud Firestore", category: "Database", logo: "firebase", color: "#FFCA28", description: "Cloud-hosted NoSQL data storage." },
      { name: "Firebase Admin SDK", category: "Server SDK", logo: "firebase", color: "#FFCA28", description: "Trusted server-side Firebase operations." },
      { name: "Brevo", category: "Email & OTP", logo: "brevo", color: "#1686F7", description: "Email delivery for verification workflows." },
    ],
  },
  {
    id: "deployment",
    title: "Deployment & Developer Tools",
    description: "Tools used to build, manage and ship LocalLens.",
    icon: Cloud,
    technologies: [
      { name: "Render", category: "Cloud hosting", logo: "render", color: "#46E3B7", description: "Backend hosting and deployment." },
      { name: "GitHub", category: "Version control", logo: "github", color: "#202943", description: "Source control and collaboration." },
      { name: "Postman", category: "API testing", logo: "postman", color: "#FF6C37", description: "Testing and inspecting API requests." },
      { name: "Visual Studio Code", category: "Code editor", logo: "vscode", color: "#22A7F2", description: "Development environment." },
    ],
  },
];

const logoSlugs = {
  react: "react",
  vite: "vite",
  javascript: "javascript",
  tailwindcss: "tailwindcss",
  framer: "framer",
  nodedotjs: "nodedotjs",
  express: "express",
  firebase: "firebase",
  brevo: "brevo",
  render: "render",
  github: "github",
  postman: "postman",
  vscode: "visualstudiocode",
};

function TechLogo({ tech }) {
  const [failed, setFailed] = useState(false);
  const slug = logoSlugs[tech.logo];

  if (slug && !failed) {
    return (
      <img
        className="tech-logo-image"
        src={`https://cdn.simpleicons.org/${slug}/${tech.color.replace("#", "")}`}
        alt={`${tech.name} logo`}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }

  if (tech.icon) {
    const Icon = tech.icon;
    return <Icon size={27} strokeWidth={1.8} aria-hidden="true" />;
  }

  return <span className="tech-logo-fallback">{tech.name.slice(0, 2).toUpperCase()}</span>;
}

export default function Tech() {
  const [query, setQuery] = useState("");

  const filteredGroups = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return technologyGroups;

    return technologyGroups
      .map((group) => ({
        ...group,
        technologies: group.technologies.filter((tech) =>
          `${tech.name} ${tech.category} ${tech.description}`.toLowerCase().includes(normalized)
        ),
      }))
      .filter((group) => group.technologies.length > 0);
  }, [query]);

  const totalTools = technologyGroups.reduce(
    (total, group) => total + group.technologies.length,
    0
  );

  return (
    <main className="technology-page">
      <section className="technology-hero">
        <div className="technology-hero-glow technology-hero-glow-one" />
        <div className="technology-hero-glow technology-hero-glow-two" />

        <motion.div
          className="technology-hero-content"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: "easeOut" }}
        >
          <span className="technology-eyebrow">
            <Sparkles size={14} /> THE ENGINE BEHIND LOCALLENS
          </span>
          <h1>
            Technology that brings
            <span> your local world closer.</span>
          </h1>
          <p>
            A look at the technologies, platforms and tools working together
            to make LocalLens intelligent, connected and easy to use.
          </p>

          <div className="technology-hero-stats">
            <div>
              <strong>{totalTools}+</strong>
              <span>Tools & technologies</span>
            </div>
            <div className="technology-stat-divider" />
            <div>
              <strong>5</strong>
              <span>Technology layers</span>
            </div>
            <div className="technology-stat-divider" />
            <div>
              <strong>1</strong>
              <span>Connected platform</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="technology-orbit-card"
          initial={{ opacity: 0, scale: 0.92, rotate: 3 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 0.75, delay: 0.15 }}
        >
          <div className="technology-orbit orbit-outer" />
          <div className="technology-orbit orbit-inner" />
          <div className="technology-orbit-core">
            <span className="technology-core-mark"><CompassMark /></span>
            <strong>LocalLens</strong>
            <small>DISCOVER • CONNECT • EXPLORE</small>
          </div>
          <span className="orbit-node orbit-node-one"><Code2 size={18} /></span>
          <span className="orbit-node orbit-node-two"><BrainCircuit size={18} /></span>
          <span className="orbit-node orbit-node-three"><Database size={18} /></span>
          <span className="orbit-node orbit-node-four"><Cloud size={18} /></span>
        </motion.div>
      </section>

      <section className="technology-content">
        <div className="technology-section-heading">
          <div>
            <span className="technology-kicker">OUR TOOLKIT</span>
            <h2>Built with the right technology.</h2>
            <p>Explore the stack behind every part of the LocalLens experience.</p>
          </div>
          <label className="technology-search">
            <Search size={17} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Find a technology..."
              aria-label="Search technologies"
            />
          </label>
        </div>

        {filteredGroups.length > 0 ? (
          <div className="technology-groups">
            {filteredGroups.map((group, groupIndex) => {
              const GroupIcon = group.icon;
              return (
                <motion.section
                  className="technology-group"
                  key={group.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{ duration: 0.45, delay: groupIndex * 0.04 }}
                >
                  <div className="technology-group-heading">
                    <span className="technology-group-icon"><GroupIcon size={20} /></span>
                    <div>
                      <h3>{group.title}</h3>
                      <p>{group.description}</p>
                    </div>
                    <span className="technology-group-count">
                      {String(group.technologies.length).padStart(2, "0")} TOOLS
                    </span>
                  </div>

                  <div className="technology-grid">
                    {group.technologies.map((tech, index) => (
                      <motion.article
                        className="technology-card"
                        key={tech.name}
                        whileHover={{ y: -5 }}
                        transition={{ type: "spring", stiffness: 280, damping: 20 }}
                      >
                        <div className="technology-card-top">
                          <div
                            className="technology-logo-wrap"
                            style={{ "--tech-accent": tech.color }}
                          >
                            <TechLogo tech={tech} />
                          </div>
                          <span className="technology-card-index">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                        </div>
                        <h4>{tech.name}</h4>
                        <span className="technology-category">{tech.category}</span>
                        <p>{tech.description}</p>
                      </motion.article>
                    ))}
                  </div>
                </motion.section>
              );
            })}
          </div>
        ) : (
          <div className="technology-empty">
            <Search size={25} />
            <h3>No matching technology</h3>
            <p>Try another tool name or category.</p>
          </div>
        )}

        <div className="technology-note">
          <ShieldCheck size={19} />
          <p>
            This showcase highlights the technologies currently used across
            LocalLens. Individual integrations may support different features
            and workflows.
          </p>
        </div>
      </section>

      <section className="technology-bottom-cta">
        <div className="technology-cta-icon"><Workflow size={25} /></div>
        <div>
          <span>BUILT TO WORK TOGETHER</span>
          <h2>Technology with a local purpose.</h2>
          <p>Every layer contributes to a simpler way to discover what's happening around you.</p>
        </div>
        <a href="/Prelogin/Events" className="technology-cta-link">
          Explore LocalLens <ArrowUpRight size={17} />
        </a>
      </section>
    </main>
  );
}

function CompassMark() {
  return (
    <svg viewBox="0 0 24 24" width="31" height="31" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
      <path d="m15.8 8.2-2.4 5.2-5.2 2.4 2.4-5.2 5.2-2.4Z" fill="currentColor" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    </svg>
  );
}
