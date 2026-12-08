
import { motion } from "framer-motion";
import {
  ShieldCheck,
  LockKeyhole,
  Database,
  UserRound,
  Cookie,
  Mail,
  Eye,
  Globe,
  RefreshCw,
  MapPin,
  Bell,
} from "lucide-react";

import "./PrivacyPolicy.css";

const policies = [
  {
    icon: Database,
    title: "1. Information We Collect",
    content: [
      "When you use LocalLens, certain information may be collected to provide and improve the platform. This may include your name, email address and authentication information when you create an account.",
      "When you contact us, we may receive the name, email address, phone number and message you choose to provide through our contact form.",
      "Event submissions may include event names, descriptions, dates, locations, registration links and other details submitted by organizers or community members.",
      "We may also process basic technical information, such as browser, device and usage information, when you access the platform.",
    ],
  },
  {
    icon: Eye,
    title: "2. How We Use Your Information",
    content: [
      "Information collected through LocalLens may be used to create and manage accounts, provide event discovery features and maintain the operation of the platform.",
      "We may use information to respond to questions, feedback and support requests, and to communicate important platform-related updates.",
      "Information submitted by community members or event organizers may be used to review and verify event details before publication.",
      "We may also use relevant information to improve the usability, reliability and functionality of LocalLens.",
    ],
  },
  {
    icon: Globe,
    title: "3. Event Information and External Sources",
    content: [
      "LocalLens helps users discover events and activities happening around their communities. Event information may be obtained from publicly accessible sources and information submitted by event organizers or community members.",
      "We aim to present useful and relevant event information, but details such as schedules, venues, registration links and availability may change. Users should verify important details with the event organizer before making plans.",
      "Some event listings may direct users to external websites. Those websites operate independently and have their own privacy policies and practices.",
    ],
  },
  {
    icon: MapPin,
    title: "4. Location Information",
    content: [
      "LocalLens is designed to help people discover experiences in their local communities. Certain location-based features may request access to your device's location, where such features are available.",
      "You can manage location permissions through your browser or device settings. You may also choose to enter a city or area manually instead of granting location access, where supported.",
      "The availability and operation of location-based features may depend on the permissions you provide.",
    ],
  },
  {
    icon: UserRound,
    title: "5. Sharing of Information",
    content: [
      "Information may be shared when necessary to operate LocalLens and provide its features.",
      "Third-party service providers may process information to support functions such as authentication, communications, hosting and platform operations.",
      "Information you intentionally provide when interacting with an event organizer or an external event registration platform may be handled by that organizer or platform under its own privacy policy.",
      "We may disclose information where required by applicable law or a valid legal process.",
    ],
  },
  {
    icon: Cookie,
    title: "6. Cookies and Local Storage",
    content: [
      "LocalLens may use browser storage technologies, including cookies and local storage, to support platform functionality and remember certain preferences.",
      "For example, your display preferences may be stored so that your chosen theme can be remembered on a later visit.",
      "You can manage or clear browser storage through your browser settings. Removing stored information may affect certain preferences or platform functionality.",
    ],
  },
  {
    icon: LockKeyhole,
    title: "7. Data Security",
    content: [
      "We aim to take reasonable steps to handle information responsibly and protect the platform against unauthorized access, misuse or disclosure.",
      "However, no website, application or method of electronic transmission can be guaranteed to be completely secure.",
      "Users should take care to protect their account credentials and avoid sharing sensitive information through public channels.",
    ],
  },
  {
    icon: Database,
    title: "8. Data Retention",
    content: [
      "Information may be retained for as long as reasonably necessary to provide the platform, maintain accounts, respond to enquiries, manage event submissions and meet applicable legal obligations.",
      "Retention periods may vary depending on the type of information and the purpose for which it was collected.",
    ],
  },
  {
    icon: UserRound,
    title: "9. Your Choices and Requests",
    content: [
      "Depending on applicable law and the features available, you may contact us to request assistance with accessing or correcting your personal information.",
      "You may also contact us to request updates to account or contact details, or assistance with deleting information associated with your account.",
      "We may need to verify your identity before processing certain requests. Some information may need to be retained where required by law or for legitimate platform operations.",
    ],
  },
  {
    icon: Globe,
    title: "10. Third-Party Services and Links",
    content: [
      "LocalLens may rely on third-party services to support certain platform functions. These services may include authentication, communication, hosting, analytics or external event resources, depending on the features being used.",
      "External websites and services are not controlled by LocalLens. We encourage users to read the privacy policies of those services before sharing information with them.",
    ],
  },
  {
    icon: Bell,
    title: "11. Communications",
    content: [
      "We may use the contact details you provide to respond to enquiries, provide account-related communications or share important information about platform functionality.",
      "If optional notifications or promotional communications are introduced, the available preferences and opt-out methods will be explained when those features are offered.",
    ],
  },
  {
    icon: RefreshCw,
    title: "12. Changes to This Privacy Policy",
    content: [
      "This Privacy Policy may be updated as LocalLens evolves, new features are introduced or applicable requirements change.",
      "Updated versions will be published on this page with a revised effective date. We encourage users to review this page periodically.",
    ],
  },
  {
    icon: Mail,
    title: "13. Contact Us",
    content: [
      "If you have questions, concerns or requests relating to this Privacy Policy or the handling of your personal information, please contact us.",
      "Email: chaitanyan25cs@rnsit.ac.in",
      "Phone: +91 7892405525",
    ],
  },
];

function PrivacyPolicy() {
  return (
    <main className="privacy-page">

      {/* HERO */}
      <section className="privacy-hero">
        <div className="privacy-container">
          <motion.div
            className="privacy-hero-content"
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="privacy-eyebrow">
              <ShieldCheck size={16} />
              <span>YOUR PRIVACY MATTERS</span>
            </div>

            <h1>
              Privacy <span>Policy</span>
            </h1>

            <p>
              Your experiences, your discoveries, your information.
              Here's how LocalLens approaches the information you share
              while exploring your local community.
            </p>

            <div className="privacy-meta">
              <span>
                <LockKeyhole size={15} />
                Information Protection
              </span>

              <span>
                <Globe size={15} />
                Built Around Community Trust
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* POLICY DOCUMENT */}
      <section className="privacy-document-section">
        <div className="privacy-container privacy-layout">

          {/* SIDEBAR */}
          <aside className="privacy-sidebar">
            <div className="privacy-sidebar-card">
              <span className="privacy-sidebar-label">
                ON THIS PAGE
              </span>

              <nav>
                {policies.map((policy, index) => (
                  <a
                    key={policy.title}
                    href={`#privacy-${index + 1}`}
                  >
                    {policy.title}
                  </a>
                ))}
              </nav>
            </div>
          </aside>

          {/* DOCUMENT */}
          <motion.article
            className="privacy-document"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
          >
            <div className="privacy-introduction">
              <div className="privacy-intro-icon">
                <ShieldCheck size={23} />
              </div>

              <div>
                <h2>Your privacy, our responsibility</h2>

                <p>
                  This Privacy Policy explains how LocalLens may collect,
                  use, store and share information when you access or use
                  our platform. Please read it carefully.
                </p>
              </div>
            </div>

            <div className="privacy-divider" />

            {policies.map((policy, index) => {
              const Icon = policy.icon;

              return (
                <section
                  className="privacy-clause"
                  id={`privacy-${index + 1}`}
                  key={policy.title}
                >
                  <div className="privacy-clause-heading">
                    <div className="privacy-clause-icon">
                      <Icon size={19} />
                    </div>

                    <h2>{policy.title}</h2>
                  </div>

                  <div className="privacy-clause-content">
                    {policy.content.map((paragraph, paragraphIndex) => (
                      <p key={paragraphIndex}>{paragraph}</p>
                    ))}
                  </div>
                </section>
              );
            })}

            <div className="privacy-document-footer">
              <ShieldCheck size={19} />

              <p>
                Your trust matters to us. Thank you for being part of
                LocalLens and helping us build a connected local community.
              </p>
            </div>
          </motion.article>
        </div>
      </section>
    </main>
  );
}

export default PrivacyPolicy;
