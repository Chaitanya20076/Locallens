
import { motion } from "framer-motion";
import {
  FileText,
  ShieldCheck,
  UserRound,
  CalendarDays,
  MapPin,
  Users,
  MessageSquare,
  Copyright,
  AlertTriangle,
  Link2,
  RefreshCw,
  Mail,
  Ban,
} from "lucide-react";

import "./Terms.css";

const terms = [
  {
    icon: ShieldCheck,
    title: "1. Acceptance of Terms",
    content: [
      "By accessing or using LocalLens, you agree to these Terms & Conditions. If you do not agree with these terms, please discontinue using the platform.",
      "These terms apply to all visitors, registered users, event organizers, and other individuals who access LocalLens.",
    ],
  },
  {
    icon: FileText,
    title: "2. About LocalLens",
    content: [
      "LocalLens is a community-focused event and local experience discovery platform designed to help people discover events, festivals, activities, and opportunities around them.",
      "The platform aims to make local discovery easier by presenting relevant event information in one place. Features and services may evolve as the platform develops.",
    ],
  },
  {
    icon: UserRound,
    title: "3. User Accounts and Responsibilities",
    content: [
      "Certain features of LocalLens may require you to create an account. You agree to provide accurate, current, and complete information when registering.",
      "You are responsible for maintaining the confidentiality of your login credentials and for activities carried out through your account.",
      "You must not impersonate another person, create accounts using misleading information, or use another person's account without permission.",
    ],
  },
  {
    icon: CalendarDays,
    title: "4. Event Information and Accuracy",
    content: [
      "LocalLens may display event information obtained from publicly available sources, external platforms, organizers, or community submissions.",
      "We aim to present useful and relevant event information, but details such as schedules, venues, registration links, prices, and availability may change.",
      "LocalLens does not guarantee that every event listing is complete, current, or error-free. Users should verify important information directly with the event organizer before making plans.",
    ],
  },
  {
    icon: MapPin,
    title: "5. Location-Based Features",
    content: [
      "LocalLens is designed to help people discover experiences in their local communities. Certain location-based features may use location information to provide relevant results.",
      "You are responsible for providing an appropriate location when using location-based discovery features. Results may not always be precise or comprehensive.",
      "Where supported, you may choose to enter a city or area manually instead of granting location access.",
    ],
  },
  {
    icon: Users,
    title: "6. Community Contributions and Submissions",
    content: [
      "LocalLens may allow users, event organizers, clubs, and communities to submit event information or other relevant content.",
      "By submitting content, you confirm that you have the necessary rights or permission to share it and that the information you provide is not knowingly false, misleading, unlawful, or harmful.",
      "Submissions may be reviewed, edited, rejected, or removed by the LocalLens administration before or after publication.",
      "Submitting an event does not guarantee that it will be published or promoted on the platform.",
    ],
  },
  {
    icon: MessageSquare,
    title: "7. Acceptable Use",
    content: [
      "You agree to use LocalLens lawfully, responsibly, and respectfully.",
      "You must not harass, threaten, impersonate, defraud, or deliberately mislead other users.",
      "You must not submit fraudulent, offensive, misleading, or unlawful information.",
      "You must not upload malicious software, attempt unauthorized access, interfere with platform operations, or misuse another user's information.",
      "You must not use LocalLens to distribute spam, scams, harmful content, or material that violates applicable laws or the rights of others.",
      "We reserve the right to restrict access or take appropriate action when these rules are violated.",
    ],
  },
  {
    icon: Copyright,
    title: "8. Intellectual Property",
    content: [
      "The LocalLens name, branding, interface, website design, graphics, and original platform materials are protected by applicable intellectual property laws.",
      "You may not reproduce, distribute, modify, or commercially exploit LocalLens materials without appropriate permission, except where permitted by law.",
      "Event descriptions, logos, photographs, and other materials belonging to third parties remain the property of their respective owners. Their appearance on LocalLens does not imply ownership or endorsement by LocalLens.",
    ],
  },
  {
    icon: Link2,
    title: "9. Third-Party Websites and Services",
    content: [
      "LocalLens may include links to external websites, event registration pages, maps, or third-party services for user convenience.",
      "These external services operate independently and are subject to their own terms, policies, and practices.",
      "LocalLens does not control or guarantee the availability, accuracy, security, or content of third-party websites. Any interaction with an external service is at your own discretion.",
    ],
  },
  {
    icon: AlertTriangle,
    title: "10. Disclaimers and Limitation of Liability",
    content: [
      "LocalLens is provided on an 'as is' and 'as available' basis. We make reasonable efforts to maintain the platform but do not guarantee uninterrupted availability or that all information will always be accurate.",
      "LocalLens is a discovery platform and is not the organizer of every event listed. We are not responsible for event cancellations, changes, venue conditions, organizer conduct, registration issues, or disputes between users and event organizers.",
      "To the extent permitted by applicable law, LocalLens shall not be liable for indirect, incidental, or consequential losses arising from the use of the platform or reliance on information displayed through it.",
    ],
  },
  {
    icon: Ban,
    title: "11. Suspension and Termination",
    content: [
      "We may restrict, suspend, or terminate access to an account if we reasonably believe that a user has violated these terms, misused the platform, or created a risk to other users or the service.",
      "Users may stop using LocalLens at any time. Account-related deletion and data handling requests will be subject to the available account controls and our Privacy Policy.",
    ],
  },
  {
    icon: ShieldCheck,
    title: "12. Privacy and Data Handling",
    content: [
      "Your use of LocalLens is also governed by our Privacy Policy, which explains how information may be collected, used, stored, and shared.",
      "Please refer to our Privacy Policy for further information about the handling of personal information.",
    ],
  },
  {
    icon: RefreshCw,
    title: "13. Changes to These Terms",
    content: [
      "We may update these Terms & Conditions as LocalLens develops, new features are introduced, or applicable requirements change.",
      "Updated terms will be published on this page. Continued use of the platform after updated terms are published indicates acceptance of the revised terms, where permitted by applicable law.",
      "We encourage users to review this page periodically.",
    ],
  },
  {
    icon: Mail,
    title: "14. Contact Us",
    content: [
      "If you have questions, concerns, or requests regarding these Terms & Conditions, please contact the LocalLens team.",
      "Email: chaitanyan25cs@rnsit.ac.in",
      "Phone: +91 7892405525",
      "Location: Bengaluru, Karnataka, India",
    ],
  },
];

function Terms() {
  return (
    <main className="terms-page">

      {/* HERO */}
      <section className="terms-hero">
        <div className="terms-container">
          <motion.div
            className="terms-hero-content"
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="terms-eyebrow">
              <FileText size={16} />
              <span>THE IMPORTANT DETAILS</span>
            </div>

            <h1>
              Terms & <span>Conditions</span>
            </h1>

            <p>
              A few ground rules to keep LocalLens useful, respectful,
              and welcoming for everyone exploring their local world.
            </p>

            <div className="terms-meta">
              <span>
                <ShieldCheck size={15} />
                Platform Guidelines
              </span>

              <span>
                <Users size={15} />
                For the LocalLens Community
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* TERMS DOCUMENT */}
      <section className="terms-document-section">
        <div className="terms-container terms-layout">

          {/* SIDEBAR */}
          <aside className="terms-sidebar">
            <div className="terms-sidebar-card">
              <span className="terms-sidebar-label">
                ON THIS PAGE
              </span>

              <nav>
                {terms.map((term, index) => (
                  <a
                    key={term.title}
                    href={`#terms-${index + 1}`}
                  >
                    {term.title}
                  </a>
                ))}
              </nav>
            </div>
          </aside>

          {/* DOCUMENT */}
          <motion.article
            className="terms-document"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
          >
            <div className="terms-introduction">
              <div className="terms-intro-icon">
                <FileText size={23} />
              </div>

              <div>
                <h2>Welcome to LocalLens</h2>

                <p>
                  These Terms & Conditions explain the basic rules and
                  responsibilities associated with accessing and using
                  LocalLens. Please read them carefully before using
                  the platform.
                </p>
              </div>
            </div>

            <div className="terms-divider" />

            {terms.map((term, index) => {
              const Icon = term.icon;

              return (
                <section
                  className="terms-clause"
                  id={`terms-${index + 1}`}
                  key={term.title}
                >
                  <div className="terms-clause-heading">
                    <div className="terms-clause-icon">
                      <Icon size={19} />
                    </div>

                    <h2>{term.title}</h2>
                  </div>

                  <div className="terms-clause-content">
                    {term.content.map((paragraph, paragraphIndex) => (
                      <p key={paragraphIndex}>{paragraph}</p>
                    ))}
                  </div>
                </section>
              );
            })}

            <div className="terms-document-footer">
              <ShieldCheck size={19} />

              <p>
                Thank you for being part of LocalLens. Let's build a
                community where local experiences are easier to discover
                and share.
              </p>
            </div>
          </motion.article>
        </div>
      </section>
    </main>
  );
}

export default Terms;
