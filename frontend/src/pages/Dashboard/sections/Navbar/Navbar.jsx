import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import {
  LayoutDashboard,
  UserRound,
  CalendarDays,
  ClipboardList,
  UsersRound,
  Sparkles,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  LocateFixed,
} from "lucide-react";

import { auth } from "../../../../firebase";
import "./Navbar.css";

const navItems = [
  {
    label: "Profile",
    path: "/dashboard/profile",
    icon: UserRound,
  },
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Events",
    path: "/events",
    icon: CalendarDays,
  },
  {
    label: "Hosted Events",
    path: "/dashboard/hosted-events",
    icon: ClipboardList,
  },
  {
    label: "Teammate",
    path: "/teammate",
    icon: UsersRound,
  },
  {
    label: "AI Guide",
    path: "/AIguide",
    icon: Sparkles,
  },
];

export default function DashboardNavbar() {
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [theme, setTheme] = useState(() => {
    return (
      localStorage.getItem("locallens-theme") ||
      document.documentElement.getAttribute("data-theme") ||
      "light"
    );
  });

  // Keep the navbar and the rest of the app on the same theme.
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.body.setAttribute("data-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";

    document.documentElement.setAttribute("data-theme", nextTheme);
    document.body.setAttribute("data-theme", nextTheme);
    localStorage.setItem("locallens-theme", nextTheme);
    setTheme(nextTheme);
  };

  const handleLogout = async () => {
    if (loggingOut) return;

    try {
      setLoggingOut(true);
      await signOut(auth);
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
      setLoggingOut(false);
    }
  };

  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="dash-sidebar">
        <button
          className="dash-brand"
          onClick={() => navigate("/dashboard")}
          aria-label="Go to LocalLens dashboard"
          title="LocalLens"
        >
          <span className="dash-brand-icon">
            <LocateFixed size={25} strokeWidth={2.2} />
          </span>
          <span className="dash-brand-name">LocalLens</span>
        </button>

        <div className="dash-nav-divider" />

        <nav
          className="dash-nav-list"
          aria-label="Dashboard navigation"
        >
          {navItems.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={label}
              to={path}
              end={path === "/dashboard"}
              className={({ isActive }) =>
                `dash-nav-link ${isActive ? "active" : ""}`
              }
              title={label}
            >
              <Icon size={21} strokeWidth={1.9} />
              <span className="dash-tooltip">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="dash-nav-bottom">
          <button
            className="dash-nav-action"
            onClick={toggleTheme}
            title={
              theme === "dark"
                ? "Switch to light mode"
                : "Switch to dark mode"
            }
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun size={21} />
            ) : (
              <Moon size={21} />
            )}

            <span className="dash-tooltip">
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </span>
          </button>

          <button
            className="dash-nav-action dash-logout"
            onClick={handleLogout}
            disabled={loggingOut}
            title="Logout"
            aria-label="Logout"
          >
            <LogOut size={21} />
            <span className="dash-tooltip">Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="dash-mobile-header">
        <button
          className="dash-mobile-brand"
          onClick={() => navigate("/dashboard")}
          aria-label="Go to LocalLens dashboard"
        >
          <span className="dash-brand-icon">
            <LocateFixed size={22} />
          </span>
          <span>LocalLens</span>
        </button>

        <button
          className="dash-mobile-menu"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
        >
          {mobileOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </header>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="dash-mobile-drawer">
          <nav aria-label="Mobile menu navigation">
            {navItems.map(({ label, path, icon: Icon }) => (
              <NavLink
                key={label}
                to={path}
                end={path === "/dashboard"}
                onClick={closeMobile}
                className={({ isActive }) =>
                  `dash-mobile-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={20} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="dash-mobile-actions">
            <button onClick={toggleTheme}>
              {theme === "dark" ? (
                <Sun size={19} />
              ) : (
                <Moon size={19} />
              )}
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </button>

            <button
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <LogOut size={19} />
              {loggingOut ? "Logging out..." : "Logout"}
            </button>
          </div>
        </div>
      )}

      {/* Mobile bottom navigation */}
      <nav
        className="dash-mobile-bottom"
        aria-label="Mobile navigation"
      >
        {navItems.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={label}
            to={path}
            end={path === "/dashboard"}
            className={({ isActive }) =>
              `dash-mobile-bottom-link ${isActive ? "active" : ""}`
            }
          >
            <Icon size={21} strokeWidth={1.9} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
