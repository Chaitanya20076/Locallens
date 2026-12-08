
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  useNavigate,
} from "react-router-dom";

import About from "./pages/About/About";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Contact from "./pages/Contact/Contact";
import Home from "./pages/Home/Home";
import PrivacyPolicy from "./pages/PrivacyPolicy/PrivacyPolicy";
import Terms from "./pages/Terms/Terms";
import Tech from "./pages/Tech/Tech";
import Login from "./pages/Login";
import OnboardingIntro from "./pages/OnboardingIntro";

import Dashboard from "./pages/Dashboard/Dashboard";
import Profile from "./pages/Dashboard/Profile";

import Events, {
  LocalEventDetails,
} from "./pages/Dashboard/sections/Events/Events";

import Teammate from "./pages/Dashboard/sections/teammate/Teammate";

import Host from "./pages/Dashboard/sections/Host/Host";

import HostedEvents from "./pages/Dashboard/sections/HostedEvents/HostedEvents";
import Exploreevents from "./pages/Explore events/Exploreevents";

// Handles successful authentication
function LoginPage() {
  const navigate = useNavigate();

  const handleLoginSuccess = (user) => {
    console.log("Successfully authenticated:", user);
    navigate("/onboarding", { replace: true });
  };

  return <Login onSuccess={handleLoginSuccess} />;
}

// Handles onboarding completion
function OnboardingPage() {
  const navigate = useNavigate();

  const handleOnboardingComplete = () => {
    navigate("/dashboard", { replace: true });
  };

  return (
    <OnboardingIntro
      onComplete={handleOnboardingComplete}
    />
  );
}

// Main application layout
function AppLayout() {
  const location = useLocation();

  const isLoginPage = location.pathname === "/login";
  const isOnboardingPage = location.pathname === "/onboarding";

  const isDashboardPage =
    location.pathname.startsWith("/dashboard");

  const isEventsPage =
    location.pathname === "/events" ||
    location.pathname.startsWith("/events/local/");

  const isPreloginEventsPage =
    location.pathname === "/Prelogin/Events";

  const isHostPage =
    location.pathname === "/host";

  const isTeammatePage =
    location.pathname === "/teammate";

  const isImmersivePage =
    isLoginPage ||
    isOnboardingPage ||
    isDashboardPage ||
    isEventsPage ||
    
    isHostPage ||
    isTeammatePage;

  return (
    <>
      {!isImmersivePage && <Navbar />}

      <Routes>
        {/* Public pages */}
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/technology" element={<Tech />} />

        {/* Authentication */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />

        {/* Dashboard */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/dashboard/profile" element={<Profile />} />

        {/* Events discovery */}
        <Route path="/events" element={<Events />} />

        {/* Public pre-login event discovery */}
        <Route
          path="/Prelogin/Events"
          element={<Exploreevents />}
        />

        {/* LocalLens hosted event details */}
        <Route
          path="/events/local/:eventId"
          element={<LocalEventDetails />}
        />

        {/* Teammate / Event Buddy Matching */}
        <Route
          path="/teammate"
          element={<Teammate />}
        />

        {/* Host an event */}
        <Route path="/host" element={<Host />} />

        {/* Hosted Events */}
        <Route
          path="/dashboard/hosted-events"
          element={<HostedEvents />}
        />
      </Routes>

      {!isImmersivePage && <Footer />}
    </>
  );
}

// Root application
function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;
