
import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Mail,
  Phone,
  MapPin,
  Send,
  MessageCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Compass,
} from "lucide-react";
import "./Contact.css";
import { API_BASE_URL } from "../../api.js";

const API_URL = API_BASE_URL;

const Contact = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({
    type: "",
    message: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (status.message) {
      setStatus({ type: "", message: "" });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: "", message: "" });

    try {
      const response = await fetch(`${API_URL}/api/contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to submit your message. Please try again."
        );
      }

      setStatus({
        type: "success",
        message:
          result.message ||
          "Your message has been submitted successfully. We'll get back to you soon!",
      });

      setFormData({
        name: "",
        email: "",
        phone: "",
        subject: "",
        message: "",
      });
    } catch (error) {
      setStatus({
        type: "error",
        message:
          error.message ||
          "Something went wrong. Please try again later.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="contact-page">
      {/* HERO */}
      <section className="contact-hero">
        <div className="contact-hero-glow contact-hero-glow-one" />
        <div className="contact-hero-glow contact-hero-glow-two" />

        <div className="contact-hero-grid" />

        <motion.div
          className="contact-hero-content"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <div className="contact-eyebrow">
            <Sparkles size={15} />
            <span>LET'S START A CONVERSATION</span>
          </div>

          <h1>
            We'd love to
            <br />
            <span>hear from you.</span>
          </h1>

          <p>
            Have a question, an idea, or an event to share?
            We're always happy to connect. Drop us a message
            and let's make something happen.
          </p>

          <div className="contact-hero-bottom">
            <span>
              <MessageCircle size={15} />
              We're just a message away
            </span>
            <span className="contact-hero-dot" />
            <span>LocalLens Community</span>
          </div>
        </motion.div>

        <motion.div
          className="contact-hero-decoration"
          animate={{ y: [0, -12, 0], rotate: [0, 4, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        >
          <div className="contact-decoration-circle">
            <MessageCircle size={43} strokeWidth={1.4} />
          </div>
          <div className="contact-decoration-orbit">
            <span />
          </div>
          <div className="contact-decoration-spark">
            <Sparkles size={22} />
          </div>
        </motion.div>
      </section>

      {/* MAIN CONTACT CONTENT */}
      <section className="contact-main">
        <div className="contact-container">
          <motion.div
            className="contact-info-column"
            initial={{ opacity: 0, x: -25 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65 }}
          >
            <div className="contact-section-label">
              <span />
              GET IN TOUCH
            </div>

            <h2>
              Let's connect
              <span>.</span>
            </h2>

            <p className="contact-info-description">
              Whether you're looking to collaborate, share an event,
              ask a question, or simply say hello â€” reach out to us.
              We'd love to hear what you have in mind.
            </p>

            <div className="contact-detail-list">
              <a
                href="tel:+917892405525"
                className="contact-detail-card"
              >
                <div className="contact-detail-icon">
                  <Phone size={21} />
                </div>

                <div className="contact-detail-text">
                  <span>PHONE NUMBER</span>
                  <strong>+91 7892405525</strong>
                  <small>Give us a call</small>
                </div>

                <ArrowUpRight className="contact-detail-arrow" size={19} />
              </a>

              <a
                href="mailto:chaitanyan25cs@rnsit.ac.in"
                className="contact-detail-card"
              >
                <div className="contact-detail-icon">
                  <Mail size={21} />
                </div>

                <div className="contact-detail-text">
                  <span>EMAIL ADDRESS</span>
                  <strong>chaitanyan25cs@rnsit.ac.in</strong>
                  <small>Send us an email</small>
                </div>

                <ArrowUpRight className="contact-detail-arrow" size={19} />
              </a>

              <div className="contact-detail-card contact-location-card">
                <div className="contact-detail-icon">
                  <MapPin size={21} />
                </div>

                <div className="contact-detail-text">
                  <span>OUR LOCATION</span>
                  <strong>Bengaluru, Karnataka</strong>
                  <small>Starting with our local community</small>
                </div>
              </div>
            </div>

            <div className="contact-response-note">
              <div className="contact-response-icon">
                <Clock size={19} />
              </div>

              <div>
                <strong>We value every message.</strong>
                <p>
                  Our team will review your enquiry and get back
                  to you as soon as possible.
                </p>
              </div>
            </div>

            <div className="contact-info-decoration">
              <span>LOCALLENS</span>
              <Sparkles size={18} />
            </div>
          </motion.div>

          {/* CONTACT FORM */}
          <motion.div
            className="contact-form-column"
            initial={{ opacity: 0, x: 25 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65 }}
          >
            <div className="contact-form-heading">
              <div>
                <span className="contact-form-kicker">WRITE TO US</span>
                <h2>Send us a message</h2>
                <p>
                  Fill in the details below and we'll take it from there.
                </p>
              </div>

              <div className="contact-form-heading-icon">
                <Send size={23} />
              </div>
            </div>

            <form className="contact-form" onSubmit={handleSubmit}>
              <div className="contact-form-row">
                <div className="contact-field">
                  <label htmlFor="contact-name">Your Name *</label>
                  <input
                    id="contact-name"
                    type="text"
                    name="name"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    maxLength={100}
                    autoComplete="name"
                  />
                </div>

                <div className="contact-field">
                  <label htmlFor="contact-email">Email Address *</label>
                  <input
                    id="contact-email"
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    maxLength={254}
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="contact-form-row">
                <div className="contact-field">
                  <label htmlFor="contact-phone">Phone Number</label>
                  <input
                    id="contact-phone"
                    type="tel"
                    name="phone"
                    placeholder="+91 XXXXX XXXXX"
                    value={formData.phone}
                    onChange={handleChange}
                    maxLength={20}
                    autoComplete="tel"
                  />
                </div>

                <div className="contact-field">
                  <label htmlFor="contact-subject">Subject *</label>
                  <select
                    id="contact-subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    required
                  >
                    <option value="" disabled>
                      Select a subject
                    </option>
                    <option value="General Enquiry">General Enquiry</option>
                    <option value="Event Submission">Event Submission</option>
                    <option value="Partnership">Partnership</option>
                    <option value="Feedback">Feedback</option>
                    <option value="Technical Support">Technical Support</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="contact-field">
                <label htmlFor="contact-message">Your Message *</label>
                <textarea
                  id="contact-message"
                  name="message"
                  placeholder="Tell us what's on your mind..."
                  value={formData.message}
                  onChange={handleChange}
                  required
                  rows={6}
                  maxLength={3000}
                />

                <div className="contact-character-count">
                  {formData.message.length}/3000 characters
                </div>
              </div>

              {status.message && (
                <div
                  className={`contact-form-status ${
                    status.type === "success"
                      ? "contact-status-success"
                      : "contact-status-error"
                  }`}
                  role="status"
                >
                  {status.type === "success" ? (
                    <CheckCircle2 size={19} />
                  ) : (
                    <AlertCircle size={19} />
                  )}
                  <span>{status.message}</span>
                </div>
              )}

              <button
                type="submit"
                className="contact-submit-button"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="contact-spinner" />
                    Sending Message...
                  </>
                ) : (
                  <>
                    Send Message
                    <ArrowUpRight size={19} />
                  </>
                )}
              </button>

              <p className="contact-form-privacy">
                <CheckCircle2 size={14} />
                Your information will only be used to respond to your enquiry.
              </p>
            </form>
          </motion.div>
        </div>
      </section>

      {/* BOTTOM STRIP */}
      <section className="contact-bottom-strip">
        <div className="contact-bottom-inner">
          <div className="contact-bottom-icon">
            <Compass size={23} />
          </div>

          <div>
            <h3>Every great connection starts somewhere.</h3>
            <p>Let's make your next conversation count.</p>
          </div>

          <a href="mailto:chaitanyan25cs@rnsit.ac.in">
            Say Hello <ArrowUpRight size={17} />
          </a>
        </div>
      </section>
    </main>
  );
};

export default Contact;
