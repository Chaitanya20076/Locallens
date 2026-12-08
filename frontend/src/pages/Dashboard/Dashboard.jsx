
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Compass,
  CalendarDays,
  MapPin,
  Sparkles,
  PlusCircle,
  UserRound,
  ArrowRight,
} from "lucide-react";

import DashboardNavbar from "./sections/Navbar/Navbar";
import Hero from "./sections/Hero/Hero";
import "./Dashboard.css";

const shortcuts = [
  {
    icon: CalendarDays,
    eyebrow: "DISCOVER",
    title: "Find your next event",
    description:
      "Explore festivals, workshops, hackathons and experiences happening around Bengaluru.",
    link: "/events",
    action: "Explore events",
  },
  {
    icon: Compass,
    eyebrow: "YOUR LOCAL GUIDE",
    title: "Let curiosity lead",
    description:
      "Get help discovering experiences and finding useful information about your city.",
    link: "/local-guide",
    action: "Meet LocalGuide",
  },
  {
    icon: PlusCircle,
    eyebrow: "COMMUNITY",
    title: "Bring an event to life",
    description:
      "Hosting an event? Share it with the LocalLens community for review.",
    link: "/host",
    action: "Host an event",
  },
];

const highlights = [
  {
    icon: MapPin,
    title: "Discover locally",
    description: "Find experiences around your city.",
  },
  {
    icon: Sparkles,
    title: "Explore smarter",
    description: "Use LocalGuide to make discovery easier.",
  },
  {
    icon: UserRound,
    title: "Build your profile",
    description: "Add your interests for a more relevant experience.",
  },
];

export default function Dashboard() {
  return (
    <div className="dashboard-layout">
      <DashboardNavbar />

      <div className="dashboard-content">
        {/* TOP ACTION BAR */}
        <header className="dashboard-topbar">
          <div className="dashboard-topbar-copy">
            <span>YOUR PERSONAL SPACE</span>
            <p>Welcome to your LocalLens dashboard.</p>
          </div>

          <Link to="/host" className="dashboard-host-button">
            <PlusCircle size={18} />
            <span>Host an Event</span>
            <ArrowUpRight size={17} />
          </Link>
        </header>

        {/* EXISTING DASHBOARD OVERVIEW */}
        <Hero />

        {/* QUICK DISCOVERY */}
        <section className="dashboard-extra-section">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-eyebrow">
                MAKE SOMETHING HAPPEN
              </span>
              <h2>Where would you like to go next?</h2>
              <p>
                Your next experience, discovery or community contribution
                starts here.
              </p>
            </div>
          </div>

          <div className="dashboard-shortcut-grid">
            {shortcuts.map((item) => {
              const Icon = item.icon;

              return (
                <article
                  className="dashboard-shortcut-card"
                  key={item.title}
                >
                  <div className="dashboard-shortcut-icon">
                    <Icon size={22} />
                  </div>

                  <span className="dashboard-eyebrow">
                    {item.eyebrow}
                  </span>

                  <h3>{item.title}</h3>

                  <p>{item.description}</p>

                  <Link
                    to={item.link}
                    className="dashboard-shortcut-link"
                  >
                    {item.action}
                    <ArrowRight size={17} />
                  </Link>
                </article>
              );
            })}
          </div>
        </section>

        {/* LOCAL LENS HIGHLIGHTS */}
        <section className="dashboard-extra-section dashboard-highlights">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-eyebrow">
                THE LOCAL LENS EXPERIENCE
              </span>
              <h2>Discover more. Experience more.</h2>
              <p>
                Everything you need to make the most of what's happening
                around you.
              </p>
            </div>
          </div>

          <div className="dashboard-highlight-grid">
            {highlights.map((item) => {
              const Icon = item.icon;

              return (
                <article
                  className="dashboard-highlight-card"
                  key={item.title}
                >
                  <div className="dashboard-highlight-icon">
                    <Icon size={21} />
                  </div>

                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* FOOTER */}
        <footer className="dashboard-page-footer">
          <span>Made for curious minds.</span>
          <span>
            LocalLens <i>•</i> Discover more.
          </span>
        </footer>
      </div>
    </div>
  );
}
