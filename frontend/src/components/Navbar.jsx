
import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  Sun,
  Moon,
  ChevronDown,
  Menu,
  X,
  ArrowUpRight,
  Compass,
  Info,
  Mail,
  ShieldCheck,
  FileText,
  Sparkles,
  MapPin,
} from "lucide-react";
import "./Navbar.css";

const moreLinks = [
  { name: "Contact", path: "/contact", icon: Mail },
  { name: "Privacy Policy", path: "/privacy", icon: ShieldCheck },
  { name: "Terms & Conditions", path: "/terms", icon: FileText },
];

const Navbar = () => {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("locallens-theme") || "light";
  });

  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("locallens-theme", theme);
  }, [theme]);

  useEffect(() => {
    const closeMenus = (event) => {
      if (!event.target.closest(".navbar-more-wrapper")) {
        setMoreOpen(false);
      }
    };

    document.addEventListener("click", closeMenus);

    return () => {
      document.removeEventListener("click", closeMenus);
    };
  }, []);

  const toggleTheme = () => {
    setTheme((current) => (current === "light" ? "dark" : "light"));
  };

  const closeMobileMenu = () => {
    setMobileOpen(false);
    setMobileMoreOpen(false);
  };

  const navClass = ({ isActive }) =>
    `navbar-link ${isActive ? "active" : ""}`;

  return (
    <header className="site-header">
      <nav className="navbar">
        {/* Brand */}
        <Link to="/" className="navbar-brand" onClick={closeMobileMenu}>
          <div className="navbar-brand-mark">
            <Compass size={27} strokeWidth={2.1} />
            <span className="brand-sparkle">
              <Sparkles size={12} />
            </span>
          </div>

          <div className="navbar-brand-copy">
            <span className="navbar-brand-name">
              Local<span>Lens</span>
            </span>
            <small>DISCOVER YOUR LOCAL WORLD</small>
          </div>
        </Link>

        {/* Desktop navigation */}
        <div className="navbar-center">
          <NavLink to="/" end className={navClass}>
            Home
          </NavLink>

          <NavLink to="/about" className={navClass}>
            About Us
          </NavLink>

          <NavLink to="/technology" className={navClass}>
            Technology
          </NavLink>

          <NavLink to="/Prelogin/Events" className={navClass}>
            Explore Events
          </NavLink>

          <div className="navbar-more-wrapper">
            <button
              type="button"
              className={`navbar-link navbar-more-trigger ${
                moreOpen ? "active" : ""
              }`}
              onClick={() => setMoreOpen((value) => !value)}
              aria-expanded={moreOpen}
            >
              More
              <ChevronDown
                size={15}
                className={moreOpen ? "chevron-open" : ""}
              />
            </button>

            {moreOpen && (
              <div className="navbar-dropdown">
                <div className="navbar-dropdown-heading">
                  <span>EXPLORE MORE</span>
                  <Sparkles size={14} />
                </div>

                {moreLinks.map((item) => {
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className="navbar-dropdown-link"
                      onClick={() => setMoreOpen(false)}
                    >
                      <span className="dropdown-link-icon">
                        <Icon size={17} />
                      </span>
                      <span>{item.name}</span>
                      <ArrowUpRight
                        size={14}
                        className="dropdown-arrow"
                      />
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right actions */}
        <div className="navbar-actions">
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          >
            {theme === "light" ? (
              <Moon size={18} />
            ) : (
              <Sun size={18} />
            )}
          </button>

          <Link to="/login" className="navbar-cta">
            Login / Signup
            <ArrowUpRight size={17} />
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="mobile-menu-toggle"
          onClick={() => setMobileOpen((value) => !value)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </nav>

      {/* Mobile navigation */}
      <div className={`mobile-navigation ${mobileOpen ? "mobile-navigation-open" : ""}`}>
        <div className="mobile-navigation-main">
          <NavLink
            to="/"
            end
            className={navClass}
            onClick={closeMobileMenu}
          >
            Home
          </NavLink>

          <NavLink
            to="/about"
            className={navClass}
            onClick={closeMobileMenu}
          >
            About Us
          </NavLink>

          <NavLink
            to="/technology"
            className={navClass}
            onClick={closeMobileMenu}
          >
            Technology
          </NavLink>

          <NavLink
            to="/Prelogin/Events"
            className={navClass}
            onClick={closeMobileMenu}
          >
            Explore Events
          </NavLink>

          <button
            type="button"
            className="mobile-more-trigger"
            onClick={() => setMobileMoreOpen((value) => !value)}
          >
            More
            <ChevronDown
              size={17}
              className={mobileMoreOpen ? "chevron-open" : ""}
            />
          </button>

          {mobileMoreOpen && (
            <div className="mobile-more-links">
              {moreLinks.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={closeMobileMenu}
                  >
                    <Icon size={16} />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="mobile-navigation-actions">
          <button
            type="button"
            className="mobile-theme-button"
            onClick={toggleTheme}
          >
            {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            {theme === "light" ? "Dark mode" : "Light mode"}
          </button>

          <Link
            to="/login"
            className="mobile-login-button"
            onClick={closeMobileMenu}
          >
            Login / Signup
            <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="mobile-navigation-footer">
          <MapPin size={14} />
          <span>Discover what's happening around you.</span>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
