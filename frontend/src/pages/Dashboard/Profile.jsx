import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { onAuthStateChanged, updateProfile } from "firebase/auth";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import {
  getDownloadURL,
  getStorage,
  ref,
  uploadBytes,
} from "firebase/storage";
import {
  ArrowLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  LoaderCircle,
  MapPin,
  Save,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";

import DashboardNavbar from "./sections/Navbar/Navbar";
import { auth, db } from "../../firebase";
import "./Profile.css";

const INTEREST_OPTIONS = [
  "Technology",
  "AI & Machine Learning",
  "Hackathons",
  "Startups",
  "Workshops",
  "Coding & Development",
  "Music",
  "Arts & Culture",
  "Festivals",
  "Photography",
  "Gaming",
  "Sports",
  "Entrepreneurship",
  "Community Events",
  "Learning & Networking",
];

const ROLE_OPTIONS = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "AI / ML Engineer",
  "Data Analyst / Data Scientist",
  "UI / UX Designer",
  "Mobile App Developer",
  "Cloud / DevOps Engineer",
  "Cybersecurity",
  "Product / Project Management",
  "Other",
];

const EXPERIENCE_OPTIONS = [
  "Just getting started",
  "Beginner",
  "Intermediate",
  "Advanced",
  "Professional",
];

const EMPTY_PROFILE = {
  name: "",
  email: "",
  tagline: "",
  bio: "",
  phone: "",
  city: "",
  college: "",
  course: "",
  studyYear: "",
  interests: [],
  preferredRole: "",
  skills: [],
  experienceLevel: "",
  github: "",
  linkedin: "",
  portfolio: "",
  photoURL: "",
  resumeURL: "",
  resumeName: "",
};

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "LL";

const normalizeUrl = (value = "") => {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

const validHttpUrl = (value = "") => {
  if (!value.trim()) return true;
  try {
    const url = new URL(normalizeUrl(value));
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

function ReadOnlyField({ label, value, placeholder = "Not added yet" }) {
  return (
    <div className="lp-read-field">
      <span>{label}</span>
      <strong>{value || placeholder}</strong>
    </div>
  );
}

function SocialLink({ href, icon: Icon, label }) {
  if (!href) return null;

  return (
    <a
      className="lp-social-link"
      href={normalizeUrl(href)}
      target="_blank"
      rel="noreferrer"
    >
      <Icon size={17} />
      {label}
      <ExternalLink size={13} />
    </a>
  );
}

export default function Profile() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [draft, setDraft] = useState(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [skillInput, setSkillInput] = useState("");
  const [customInterest, setCustomInterest] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [resumeFile, setResumeFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [verification, setVerification] = useState({
    college: { status: "idle", value: "", message: "" },
    github: { status: "idle", value: "", message: "" },
    linkedin: { status: "idle", value: "", message: "" },
  });
  const [verifying, setVerifying] = useState({});
  const photoInputRef = useRef(null);
  const resumeInputRef = useRef(null);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        if (active) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      setUser(currentUser);

      try {
        const snapshot = await getDoc(doc(db, "users", currentUser.uid));
        const saved = snapshot.exists() ? snapshot.data() : {};

        const loadedProfile = {
          ...EMPTY_PROFILE,
          ...saved,
          name: saved.name || currentUser.displayName || "",
          email: currentUser.email || saved.email || "",
          interests: Array.isArray(saved.interests) ? saved.interests : [],
          skills: Array.isArray(saved.skills) ? saved.skills : [],
        };

        if (!active) return;
        setProfile(loadedProfile);
        setDraft(loadedProfile);
      } catch (err) {
        console.error("Profile loading failed:", err);
        if (active) setError("We couldn't load your profile. Please refresh and try again.");
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview("");
      return undefined;
    }

    const objectUrl = URL.createObjectURL(photoFile);
    setPhotoPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [photoFile]);

  const completionItems = useMemo(
    () => [
      Boolean(profile.name),
      Boolean(profile.email),
      Boolean(profile.tagline),
      Boolean(profile.bio),
      Boolean(profile.phone),
      Boolean(profile.city),
      Boolean(profile.college),
      Boolean(profile.course),
      Boolean(profile.studyYear),
      profile.interests.length > 0,
      Boolean(profile.preferredRole),
      profile.skills.length > 0,
      Boolean(profile.github || profile.linkedin || profile.portfolio),
      Boolean(profile.photoURL),
      Boolean(profile.resumeURL),
    ],
    [profile]
  );

  const completion = Math.round(
    (completionItems.filter(Boolean).length / completionItems.length) * 100
  );

  const updateDraft = (field, value) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setError("");
    setSuccess("");
  };

  
const verifyProfileField = async (field, rawValue) => {
  const value = String(rawValue || "").trim();

  if (!value) {
    setVerification((current) => ({
      ...current,
      [field]: { status: "idle", value: "", message: "" },
    }));
    return;
  }

  const normalized = field === "college" ? value : normalizeUrl(value);

  if (field !== "college" && !validHttpUrl(value)) {
    setVerification((current) => ({
      ...current,
      [field]: {
        status: "invalid",
        value,
        message: "Please enter a valid profile URL.",
      },
    }));
    return;
  }

  setVerifying((current) => ({ ...current, [field]: true }));

  setVerification((current) => ({
    ...current,
    [field]: {
      status: "checking",
      value,
      message: "Checking public sources...",
    },
  }));

  try {
    const apiBase = (
      import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
    ).replace(/\/+$/, "");

    const response = await fetch(
      `${apiBase}/api/verification/profile`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: field,
          value: normalized,
        }),
      }
    );

    // Read response as text first to avoid unexpected JSON parsing errors
    const responseText = await response.text();

    if (!responseText.trim()) {
      throw new Error(
        `Backend returned an empty response (HTTP ${response.status}).`
      );
    }

    let result;

    try {
      result = JSON.parse(responseText);
    } catch {
      console.error("Invalid backend response:", responseText);
      throw new Error(
        `Backend returned invalid JSON (HTTP ${response.status}).`
      );
    }

    if (!response.ok) {
      throw new Error(
        result.message || `Verification failed (HTTP ${response.status}).`
      );
    }

    setVerification((current) => ({
      ...current,
      [field]: {
        status: result.status,
        value,
        message: result.message,
        matchedUrl: result.matchedUrl || "",
      },
    }));

  } catch (err) {
    console.error("Profile verification error:", err);

    setVerification((current) => ({
      ...current,
      [field]: {
        status: "unavailable",
        value,
        message: err.message || "Couldn't verify right now. Please try again.",
      },
    }));

  } finally {
    setVerifying((current) => ({
      ...current,
      [field]: false,
    }));
  }
};


  const renderVerification = (field, currentValue) => {
    const item = verification[field];
    if (!currentValue?.trim()) return null;
    if (item.value !== currentValue.trim()) {
      return <small className="lp-verify-hint lp-verify-idle">Verify this entry to check whether it exists.</small>;
    }
    if (item.status === "checking") {
      return <small className="lp-verify-hint lp-verify-checking"><LoaderCircle size={13} /> Checking public sources...</small>;
    }
    if (item.status === "verified") {
      return <small className="lp-verify-hint lp-verify-valid"><CheckCircle2 size={13} /> Existing and verified</small>;
    }
    if (item.status === "invalid") {
      return <small className="lp-verify-hint lp-verify-invalid"><X size={13} /> {item.message || "No matching public profile found."}</small>;
    }
    if (item.status === "unavailable") {
      return <small className="lp-verify-hint lp-verify-unavailable">{item.message}</small>;
    }
    return <small className="lp-verify-hint lp-verify-invalid">{item.message || "Could not verify this entry."}</small>;
  };

  const toggleInterest = (interest) => {
    setDraft((current) => ({
      ...current,
      interests: current.interests.includes(interest)
        ? current.interests.filter((item) => item !== interest)
        : [...current.interests, interest],
    }));
  };

  const addCustomInterest = () => {
    const value = customInterest.trim();
    if (!value) return;

    if (!draft.interests.some((item) => item.toLowerCase() === value.toLowerCase())) {
      updateDraft("interests", [...draft.interests, value]);
    }
    setCustomInterest("");
  };

  const addSkill = () => {
    const value = skillInput.trim();
    if (!value) return;

    if (!draft.skills.some((item) => item.toLowerCase() === value.toLowerCase())) {
      updateDraft("skills", [...draft.skills, value]);
    }
    setSkillInput("");
  };

  const removeSkill = (skill) => {
    updateDraft("skills", draft.skills.filter((item) => item !== skill));
  };

  const removeInterest = (interest) => {
    updateDraft(
      "interests",
      draft.interests.filter((item) => item !== interest)
    );
  };

  const startEditing = () => {
    setDraft(profile);
    setPhotoFile(null);
    setResumeFile(null);
    setError("");
    setSuccess("");
    setEditing(true);
  };

  const cancelEditing = () => {
    setDraft(profile);
    setPhotoFile(null);
    setResumeFile(null);
    setError("");
    setEditing(false);
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Profile photo must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    setPhotoFile(file);
    setError("");
  };

  const handleResumeChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setError("Please upload your resume as a PDF.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Resume must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    setResumeFile(file);
    setError("");
  };

  const uploadProfileFile = async (file, path) => {
    const storage = getStorage(auth.app);
    const fileRef = ref(storage, path);
    await uploadBytes(fileRef, file, { contentType: file.type });
    return getDownloadURL(fileRef);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!user) {
      setError("Please sign in again to update your profile.");
      return;
    }

    if (!draft.name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!validHttpUrl(draft.github) || !validHttpUrl(draft.linkedin) || !validHttpUrl(draft.portfolio)) {
      setError("Please enter valid website links, including the correct address.");
      return;
    }

    const requiredChecks = ["college", "github", "linkedin"];
    const failedCheck = requiredChecks.find((field) => {
      const value = String(draft[field] || "").trim();
      if (!value) return false;
      const check = verification[field];
      return check.value !== value || check.status !== "verified";
    });
    if (failedCheck) {
      setError(`Please verify your ${failedCheck === "github" ? "GitHub profile" : failedCheck === "linkedin" ? "LinkedIn profile" : "college"} before saving. If verification is unavailable, retry in a moment.`);
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      let photoURL = profile.photoURL || "";
      let resumeURL = profile.resumeURL || "";
      let resumeName = profile.resumeName || "";

      if (photoFile) {
        photoURL = await uploadProfileFile(
          photoFile,
          `users/${user.uid}/profile/profile-photo-${Date.now()}`
        );
      }

      if (resumeFile) {
        resumeURL = await uploadProfileFile(
          resumeFile,
          `users/${user.uid}/resume/${Date.now()}-${resumeFile.name}`
        );
        resumeName = resumeFile.name;
      }

      const updatedProfile = {
        ...draft,
        name: draft.name.trim(),
        email: user.email || profile.email,
        tagline: draft.tagline.trim(),
        bio: draft.bio.trim(),
        github: draft.github.trim(),
        linkedin: draft.linkedin.trim(),
        portfolio: draft.portfolio.trim(),
        verification: {
          college: verification.college.status === "verified" ? "verified" : "unverified",
          github: verification.github.status === "verified" ? "verified" : "unverified",
          linkedin: verification.linkedin.status === "verified" ? "verified" : "unverified",
          checkedAt: new Date().toISOString(),
        },
        photoURL,
        resumeURL,
        resumeName,
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, "users", user.uid), updatedProfile, { merge: true });

      if (user.displayName !== updatedProfile.name) {
        await updateProfile(user, { displayName: updatedProfile.name });
      }

      const cleanProfile = {
        ...updatedProfile,
        updatedAt: new Date(),
      };

      setProfile(cleanProfile);
      setDraft(cleanProfile);
      setPhotoFile(null);
      setResumeFile(null);
      setEditing(false);
      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      console.error("Profile save failed:", err);
      setError(
        err.code === "storage/unauthorized"
          ? "Firebase Storage permission denied. Please check your Storage rules."
          : "We couldn't save your profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const displayedPhoto = photoPreview || profile.photoURL;

  if (loading) {
    return (
      <div className="lp-shell">
        <DashboardNavbar />
        <main className="lp-page">
          <div className="lp-loading">
            <LoaderCircle className="lp-spinner" size={30} />
            <p>Loading your profile...</p>
          </div>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="lp-shell">
        <DashboardNavbar />
        <main className="lp-page">
          <div className="lp-empty-state">
            <UserRound size={34} />
            <h2>Sign in to view your profile</h2>
            <Link to="/login" className="lp-primary-button">Go to login</Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="lp-shell">
      <DashboardNavbar />

      <main className="lp-page">
        <div className="lp-page-heading">
          <div>
            <Link to="/dashboard" className="lp-back-link">
              <ArrowLeft size={16} /> Back to dashboard
            </Link>
            <span className="lp-eyebrow">YOUR LOCAL LENS IDENTITY</span>
            <h1>Your profile</h1>
            <p>
              A little about you helps the LocalLens community connect with
              the right people and experiences.
            </p>
          </div>

          {!editing ? (
            <button className="lp-primary-button" onClick={startEditing}>
              <Edit3 size={17} /> Edit profile
            </button>
          ) : (
            <div className="lp-heading-actions">
              <button className="lp-secondary-action" onClick={cancelEditing} disabled={saving}>
                <X size={16} /> Cancel
              </button>
              <button
                className="lp-primary-button"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? <LoaderCircle className="lp-spinner" size={17} /> : <Save size={17} />}
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          )}
        </div>

        {error && <div className="lp-alert lp-alert-error">{error}</div>}
        {success && <div className="lp-alert lp-alert-success"><CheckCircle2 size={17} />{success}</div>}

        <section className="lp-profile-banner">
          <div className="lp-banner-orbit lp-banner-orbit-one" />
          <div className="lp-banner-orbit lp-banner-orbit-two" />

          <div className="lp-avatar-wrap">
            {displayedPhoto ? (
              <img src={displayedPhoto} alt="Profile" className="lp-avatar-image" />
            ) : (
              <div className="lp-avatar-fallback">{getInitials(profile.name)}</div>
            )}

            {editing && (
              <>
                <button
                  type="button"
                  className="lp-camera-button"
                  onClick={() => photoInputRef.current?.click()}
                  aria-label="Upload profile photo"
                >
                  <Camera size={17} />
                </button>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoChange}
                  hidden
                />
              </>
            )}
          </div>

          <div className="lp-banner-info">
            <span className="lp-banner-kicker"><Sparkles size={14} /> YOUR PROFILE</span>
            <h2>{profile.name || "Your name"}</h2>
            <p>{profile.tagline || "Add a tagline that tells the community a little about you."}</p>
            <div className="lp-banner-meta">
              {profile.city && <span><MapPin size={14} />{profile.city}</span>}
              {profile.preferredRole && <span><BriefcaseBusiness size={14} />{profile.preferredRole}</span>}
            </div>
          </div>

          <div className="lp-completion">
            <strong>{completion}%</strong>
            <span>Profile strength</span>
            <div className="lp-completion-track">
              <span style={{ width: `${completion}%` }} />
            </div>
          </div>
        </section>

        <form className="lp-sections" onSubmit={handleSave}>
          {/* PERSONAL DETAILS */}
          <section className="lp-card">
            <div className="lp-card-heading">
              <div className="lp-section-icon"><UserRound size={20} /></div>
              <div>
                <span className="lp-eyebrow">SECTION 01</span>
                <h2>Personal details</h2>
                <p>The basics that help people know who you are.</p>
              </div>
              <span className="lp-section-status">{editing ? "EDITING" : "PERSONAL"}</span>
            </div>

            <div className="lp-form-grid">
              <label className="lp-field">
                <span>Full name <b>*</b></span>
                {editing ? (
                  <input value={draft.name} onChange={(e) => updateDraft("name", e.target.value)} placeholder="Your full name" required maxLength={80} />
                ) : <strong>{profile.name || "Not added yet"}</strong>}
              </label>

              <label className="lp-field">
                <span>Email address <small>VERIFIED · LOCKED</small></span>
                <input value={profile.email || user.email || ""} disabled readOnly />
              </label>

              <label className="lp-field">
                <span>Phone number</span>
                {editing ? (
                  <input type="tel" value={draft.phone} onChange={(e) => updateDraft("phone", e.target.value)} placeholder="+91 98765 43210" maxLength={20} />
                ) : <strong>{profile.phone || "Not added yet"}</strong>}
              </label>

              <label className="lp-field">
                <span>City / Location</span>
                {editing ? (
                  <input value={draft.city} onChange={(e) => updateDraft("city", e.target.value)} placeholder="e.g. Bengaluru" maxLength={80} />
                ) : <strong>{profile.city || "Not added yet"}</strong>}
              </label>

              
<label className="lp-field">
  <span>College / Institution</span>

  {editing ? (
    <>
      <input
        value={draft.college}
        onChange={(e) => {
          updateDraft("college", e.target.value);
          setVerification((v) => ({
            ...v,
            college: { status: "idle", value: "", message: "" },
          }));
        }}
        onBlur={() => verifyProfileField("college", draft.college)}
        placeholder="Your college or institution"
        maxLength={120}
      />

      {renderVerification("college", draft.college)}

      <button
        type="button"
        className="lp-verify-button"
        disabled={!draft.college.trim() || verifying.college}
        onClick={() => verifyProfileField("college", draft.college)}
      >
        {verifying.college ? "Checking..." : "Verify college"}
      </button>
    </>
  ) : (
    <strong>{profile.college || "Not added yet"}</strong>
  )}
</label>

              <label className="lp-field">
                <span>Course / Degree</span>
                {editing ? (
                  <input value={draft.course} onChange={(e) => updateDraft("course", e.target.value)} placeholder="e.g. B.E. Computer Science" maxLength={100} />
                ) : <strong>{profile.course || "Not added yet"}</strong>}
              </label>

              <label className="lp-field">
                <span>Year of study</span>
                {editing ? (
                  <select value={draft.studyYear} onChange={(e) => updateDraft("studyYear", e.target.value)}>
                    <option value="">Select year</option>
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                    <option value="Graduate">Graduate</option>
                    <option value="Working Professional">Working Professional</option>
                    <option value="Other">Other</option>
                  </select>
                ) : <strong>{profile.studyYear || "Not added yet"}</strong>}
              </label>

              <label className="lp-field lp-field-full">
                <span>Profile tagline</span>
                {editing ? (
                  <input value={draft.tagline} onChange={(e) => updateDraft("tagline", e.target.value)} placeholder="e.g. Building ideas, one line of code at a time." maxLength={120} />
                ) : <strong>{profile.tagline || "Add a short line that describes you."}</strong>}
                <small className="lp-field-hint">A short introduction shown under your name. Up to 120 characters.</small>
              </label>

              <label className="lp-field lp-field-full">
                <span>About you</span>
                {editing ? (
                  <textarea value={draft.bio} onChange={(e) => updateDraft("bio", e.target.value)} placeholder="Tell the community about yourself, what you enjoy learning, building or exploring..." rows={4} maxLength={600} />
                ) : <p className="lp-read-bio">{profile.bio || "You haven't added an introduction yet."}</p>}
                {editing && <small className="lp-field-hint">{draft.bio.length}/600 characters</small>}
              </label>
            </div>
          </section>

          {/* INTERESTS */}
          <section className="lp-card">
            <div className="lp-card-heading">
              <div className="lp-section-icon"><Sparkles size={20} /></div>
              <div>
                <span className="lp-eyebrow">SECTION 02</span>
                <h2>Interests & experiences</h2>
                <p>Choose what you're curious about. Select as many as you like.</p>
              </div>
              <span className="lp-section-status">{profile.interests.length} SELECTED</span>
            </div>

            {editing ? (
              <>
                <div className="lp-interest-grid">
                  {INTEREST_OPTIONS.map((interest) => {
                    const selected = draft.interests.includes(interest);
                    return (
                      <button
                        type="button"
                        key={interest}
                        className={`lp-choice-chip ${selected ? "selected" : ""}`}
                        onClick={() => toggleInterest(interest)}
                      >
                        {selected && <Check size={14} />}
                        {interest}
                      </button>
                    );
                  })}
                </div>

                <div className="lp-custom-interest">
                  <input
                    value={customInterest}
                    onChange={(e) => setCustomInterest(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomInterest();
                      }
                    }}
                    placeholder="Add another interest..."
                  />
                  <button type="button" onClick={addCustomInterest}>Add interest</button>
                </div>

                {draft.interests.filter((item) => !INTEREST_OPTIONS.includes(item)).length > 0 && (
                  <div className="lp-selected-custom">
                    {draft.interests.filter((item) => !INTEREST_OPTIONS.includes(item)).map((item) => (
                      <button type="button" key={item} onClick={() => removeInterest(item)}>
                        {item} <X size={13} />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="lp-read-chips">
                {profile.interests.length ? profile.interests.map((interest) => (
                  <span key={interest}>{interest}</span>
                )) : <p className="lp-muted">No interests selected yet.</p>}
              </div>
            )}
          </section>

          {/* TECH / PROFESSIONAL */}
          <section className="lp-card">
            <div className="lp-card-heading">
              <div className="lp-section-icon"><Code2 size={20} /></div>
              <div>
                <span className="lp-eyebrow">SECTION 03</span>
                <h2>Tech & professional details</h2>
                <p>Showcase your skills, interests and work to the community.</p>
              </div>
              <span className="lp-section-status">PORTFOLIO</span>
            </div>

            <div className="lp-form-grid">
              <label className="lp-field">
                <span>Preferred role</span>
                {editing ? (
                  <select value={draft.preferredRole} onChange={(e) => updateDraft("preferredRole", e.target.value)}>
                    <option value="">Choose a role</option>
                    {ROLE_OPTIONS.map((role) => <option key={role} value={role}>{role}</option>)}
                  </select>
                ) : <strong>{profile.preferredRole || "Not added yet"}</strong>}
              </label>

              <label className="lp-field">
                <span>Experience level</span>
                {editing ? (
                  <select value={draft.experienceLevel} onChange={(e) => updateDraft("experienceLevel", e.target.value)}>
                    <option value="">Choose experience level</option>
                    {EXPERIENCE_OPTIONS.map((level) => <option key={level} value={level}>{level}</option>)}
                  </select>
                ) : <strong>{profile.experienceLevel || "Not added yet"}</strong>}
              </label>

              <div className="lp-field lp-field-full">
                <span>Technical skills</span>
                {editing ? (
                  <>
                    <div className="lp-skill-entry">
                      <input
                        value={skillInput}
                        onChange={(e) => setSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addSkill();
                          }
                        }}
                        placeholder="Add a skill (e.g. React, Python, Figma)"
                      />
                      <button type="button" onClick={addSkill}>Add skill</button>
                    </div>
                    <div className="lp-read-chips lp-skill-chips">
                      {draft.skills.map((skill) => (
                        <button type="button" key={skill} onClick={() => removeSkill(skill)}>
                          {skill}<X size={13} />
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="lp-read-chips">
                    {profile.skills.length ? profile.skills.map((skill) => <span key={skill}>{skill}</span>) : <p className="lp-muted">No skills added yet.</p>}
                  </div>
                )}
              </div>

              <label className="lp-field">
                <span>GitHub profile</span>
                {editing ? (
                  <div className="lp-input-with-icon">
                    <Code2 size={17} />
                    <input value={draft.github} onChange={(e) => { updateDraft("github", e.target.value); setVerification((v) => ({ ...v, github: { status: "idle", value: "", message: "" } })); }} onBlur={() => verifyProfileField("github", draft.github)} placeholder="github.com/username" />
                    {renderVerification("github", draft.github)}
                    <button type="button" className="lp-verify-button" disabled={!draft.github.trim() || verifying.github} onClick={() => verifyProfileField("github", draft.github)}>{verifying.github ? "Checking..." : "Verify GitHub"}</button>
                  </div>
                ) : <strong>{profile.github || "Not added yet"}</strong>}
              </label>

              <label className="lp-field">
                <span>LinkedIn profile</span>
                {editing ? (
                  <div className="lp-input-with-icon">
                    <BriefcaseBusiness size={17} />
                    <input value={draft.linkedin} onChange={(e) => { updateDraft("linkedin", e.target.value); setVerification((v) => ({ ...v, linkedin: { status: "idle", value: "", message: "" } })); }} onBlur={() => verifyProfileField("linkedin", draft.linkedin)} placeholder="linkedin.com/in/username" />
                    {renderVerification("linkedin", draft.linkedin)}
                    <button type="button" className="lp-verify-button" disabled={!draft.linkedin.trim() || verifying.linkedin} onClick={() => verifyProfileField("linkedin", draft.linkedin)}>{verifying.linkedin ? "Checking..." : "Verify LinkedIn"}</button>
                  </div>
                ) : <strong>{profile.linkedin || "Not added yet"}</strong>}
              </label>

              <label className="lp-field lp-field-full">
                <span>Portfolio / Personal website</span>
                {editing ? (
                  <div className="lp-input-with-icon">
                    <Globe size={17} />
                    <input value={draft.portfolio} onChange={(e) => updateDraft("portfolio", e.target.value)} placeholder="yourportfolio.com" />
                  </div>
                ) : <strong>{profile.portfolio || "Not added yet"}</strong>}
              </label>
            </div>

            {!editing && (
              <div className="lp-social-links">
                <SocialLink href={profile.github} icon={Code2} label="GitHub" />
                <SocialLink href={profile.linkedin} icon={BriefcaseBusiness} label="LinkedIn" />
                <SocialLink href={profile.portfolio} icon={Globe} label="Portfolio" />
              </div>
            )}

            <div className="lp-upload-grid">
              <div className="lp-upload-card">
                <div className="lp-upload-icon"><FileText size={21} /></div>
                <div className="lp-upload-copy">
                  <strong>Resume / CV</strong>
                  <p>{resumeFile?.name || profile.resumeName || "PDF document · Maximum 5 MB"}</p>
                </div>

                {editing ? (
                  <>
                    <button type="button" className="lp-upload-button" onClick={() => resumeInputRef.current?.click()}>
                      {profile.resumeURL || resumeFile ? "Replace" : "Upload PDF"}
                    </button>
                    <input
                      ref={resumeInputRef}
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={handleResumeChange}
                      hidden
                    />
                  </>
                ) : profile.resumeURL ? (
                  <a className="lp-upload-button" href={profile.resumeURL} target="_blank" rel="noreferrer">
                    <Download size={15} /> View
                  </a>
                ) : <span className="lp-not-added">Not uploaded</span>}
              </div>

              <div className="lp-upload-card">
                <div className="lp-upload-icon"><GraduationCap size={21} /></div>
                <div className="lp-upload-copy">
                  <strong>Profile photo</strong>
                  <p>{photoFile?.name || (profile.photoURL ? "Photo added" : "JPG, PNG or WEBP · Maximum 5 MB")}</p>
                </div>
                {editing ? (
                  <button type="button" className="lp-upload-button" onClick={() => photoInputRef.current?.click()}>
                    {profile.photoURL || photoFile ? "Change" : "Upload"}
                  </button>
                ) : profile.photoURL ? (
                  <span className="lp-upload-done"><CheckCircle2 size={16} /> Added</span>
                ) : <span className="lp-not-added">Not added</span>}
              </div>
            </div>
          </section>

          {editing && (
            <div className="lp-save-bar">
              <span>Your changes are saved only when you select Save Changes.</span>
              <div>
                <button type="button" className="lp-secondary-action" onClick={cancelEditing} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="lp-primary-button" disabled={saving}>
                  {saving ? <LoaderCircle className="lp-spinner" size={17} /> : <Save size={17} />}
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </div>
          )}
        </form>

        <footer className="lp-footer">
          <span>Made for curious minds.</span>
          <span>LocalLens <i>•</i> Your identity, your journey.</span>
        </footer>
      </main>
    </div>
  );
}
