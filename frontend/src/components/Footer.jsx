
import {
  Compass,
  ArrowUpRight,
  Camera,
  BriefcaseBusiness,
  Code2,
  Mail,
  MapPin,
  Sparkles,
} from "lucide-react";

import { Link } from "react-router-dom";
import "./Footer.css";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">

      {/* GIANT BACKGROUND BRANDING */}
      <div className="footer-watermark" aria-hidden="true">
        LOCALLENS
      </div>

      <div className="footer-container">

        {/* BRAND */}
        <div className="footer-brand">
          <Link to="/" className="footer-logo">
            <div className="footer-logo-icon">
              <Compass size={29} />
              <Sparkles size={12} className="footer-logo-sparkle" />
            </div>

            <span>
              Local<span>Lens</span>
            </span>
          </Link>

          <p className="footer-tagline">
            Your city is full of stories.
            <br />
            Let's help you discover them.
          </p>

          <div className="footer-location">
            <MapPin size={15} />
            <span>Starting with Bengaluru, India</span>
          </div>

          <div className="footer-socials">
            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              title="Instagram"
            >
              <Camera size={18} />
            </a>

            <a
              href="https://www.linkedin.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
              title="LinkedIn"
            >
              <BriefcaseBusiness size={18} />
            </a>

            <a
              href="https://github.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              title="GitHub"
            >
              <Code2 size={18} />
            </a>

            <a
              href="mailto:hello@locallens.in"
              aria-label="Email LocalLens"
              title="Email"
            >
              <Mail size={18} />
            </a>
          </div>
        </div>

        {/* EXPLORE */}
        <div className="footer-column">
          <h3>Explore</h3>
          <Link to="/">Home</Link>
          <Link to="/about">About LocalLens</Link>
          <Link to="/events">Explore Events</Link>
          <Link to="/events">Festivals</Link>
          <Link to="/events">Workshops</Link>
          <Link to="/events">Hackathons</Link>
        </div>

        {/* PLATFORM */}
        <div className="footer-column">
          <h3>Platform</h3>
          <Link to="/events">Discover Events</Link>
          <Link to="/login">AI Event Guide</Link>
          <Link to="/login">Save Experiences</Link>
          <Link to="/signup">Join Community</Link>
          <Link to="/login">Contribute an Event</Link>
        </div>

        {/* INFORMATION */}
        <div className="footer-column">
          <h3>Information</h3>
          <Link to="/contact">Contact Us</Link>
          <Link to="/help">Help Center</Link>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms & Conditions</Link>
        </div>

        {/* CTA */}
        <div className="footer-cta">
          <div className="footer-cta-icon">
            <Sparkles size={19} />
          </div>

          <h3>Your next story is out there.</h3>

          <p>
            Stop missing out on the experiences happening around you.
          </p>

          <Link to="/events" className="footer-cta-link">
            Start exploring
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>

      {/* DIVIDER */}
      <div className="footer-divider" />

      {/* BOTTOM BAR */}
      <div className="footer-bottom">
        <p>
          © {currentYear} <strong>LocalLens</strong>. All rights reserved.
        </p>

        <div className="footer-bottom-links">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/contact">Contact</Link>
        </div>

        <span className="footer-made">
          Made with <span>♥</span> for curious explorers.
        </span>
      </div>
    </footer>
  );
};

export default Footer;
