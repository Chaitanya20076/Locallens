
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  getDocs,
  getDoc,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";

import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  FileText,
  Image,
  LoaderCircle,
  MapPin,
  Save,
  ShieldCheck,
  Ticket,
  UserRound,
  WandSparkles,
  X,
} from "lucide-react";

import { auth, db } from "../../../../firebase";
import DashboardNavbar from "../Navbar/Navbar";
import "./Host.css";

/* =========================================
   SECTION CONFIGURATION
========================================= */

const SECTIONS = [
  {
    id: "basics",
    title: "Event basics",
    description: "Tell us what your event is about.",
    icon: FileText,
  },
  {
    id: "schedule",
    title: "Date & schedule",
    description: "When will your event take place?",
    icon: CalendarDays,
  },
  {
    id: "location",
    title: "Location",
    description: "Where can people attend your event?",
    icon: MapPin,
  },
  {
    id: "organiser",
    title: "Organiser",
    description: "Who is responsible for this event?",
    icon: UserRound,
  },
  {
    id: "registration",
    title: "Registration",
    description: "How can people participate?",
    icon: Ticket,
  },
  {
    id: "media",
    title: "Media & promotion",
    description: "Make your event stand out.",
    icon: Image,
  },
  {
    id: "policies",
    title: "Review & policies",
    description: "A few final details before submission.",
    icon: ShieldCheck,
  },
];

const INITIAL_FORM = {
  basics: {
    title: "",
    tagline: "",
    description: "",
    category: "",
    subcategory: "",
    eventType: "",
    format: "in_person",
    language: "English",
    audience: "Everyone",
    experienceLevel: "All levels",
    tags: "",
  },

  schedule: {
    startDate: "",
    endDate: "",
    startTime: "",
    endTime: "",
    timezone: "Asia/Kolkata",
    registrationStart: "",
    registrationEnd: "",
    isRecurring: "no",
    recurrence: "",
  },

  location: {
    venueName: "",
    address: "",
    area: "",
    city: "Bengaluru",
    state: "Karnataka",
    country: "India",
    pincode: "",
    mapsUrl: "",
    parking: "",
    accessibility: "",
    onlinePlatform: "",
    meetingUrl: "",
    joiningInstructions: "",
  },

  organiser: {
    name: "",
    email: "",
    phone: "",
    whatsapp: "",
    organisationName: "",
    organisationType: "Individual organiser",
    designation: "",
    website: "",
    organisationDescription: "",
    instagram: "",
    linkedin: "",
  },

  registration: {
    registrationRequired: "yes",
    registrationMode: "platform", // platform | external
    pricing: "free",
    capacity: "",
    approval: "automatic",
    waitlist: "no",
    groupRegistration: "no",
    externalRegistrationUrl: "",
    externalPlatformName: "",
    ticketName: "General Admission",
    ticketPrice: "",
    ticketQuantity: "",
    registrationInstructions: "",
    // Host configures which attendee fields the LocalLens registration form collects.
    attendeeFields: ["fullName", "email"],
    customQuestions: [],
    collectEmergencyContact: false,
    requireTermsAcceptance: true,
    attendeeTerms: "",
    confirmationMessage: "Your registration is confirmed. We look forward to seeing you!",
  },

  media: {
    coverImageUrl: "",
    posterUrl: "",
    galleryUrls: "",
    brochureUrl: "",
    eventWebsite: "",
    promotionalVideoUrl: "",
    instagram: "",
    linkedin: "",
  },

  policies: {
    cancellationPolicy: "",
    codeOfConduct: "",
    accessibilityNotes: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    ageRestriction: "All ages",
    termsAccepted: false,
    accuracyConfirmed: false,
    permissionConfirmed: false,
  },
};

const categories = [
  "Technology",
  "Hackathon",
  "Workshop",
  "Conference",
  "Education",
  "Music",
  "Festival",
  "Arts & Culture",
  "Food & Drink",
  "Sports",
  "Fitness & Wellness",
  "Business & Networking",
  "Community & Social",
  "Entertainment",
  "Other",
];

const eventTypes = [
  "Workshop",
  "Hackathon",
  "Conference",
  "Seminar",
  "Meetup",
  "Festival",
  "Concert",
  "Competition",
  "Sports event",
  "Exhibition",
  "Networking event",
  "Other",
];

/* =========================================
   FORM COMPONENTS
========================================= */

const Field = ({
  label,
  required = false,
  recommended = false,
  hint,
  children,
}) => (
  <div className="host-field">
    <div className="host-field-label">
      <label>{label}</label>

      {required && <span className="host-required">Required</span>}

      {!required && recommended && (
        <span className="host-recommended">Recommended</span>
      )}

      {!required && !recommended && (
        <span className="host-optional">Optional</span>
      )}
    </div>

    {children}

    {hint && <small className="host-field-hint">{hint}</small>}
  </div>
);

const Input = ({ value, onChange, ...props }) => (
  <input
    value={value ?? ""}
    onChange={(event) => onChange(event.target.value)}
    {...props}
  />
);

const TextArea = ({ value, onChange, ...props }) => (
  <textarea
    value={value ?? ""}
    onChange={(event) => onChange(event.target.value)}
    {...props}
  />
);

const Select = ({ value, onChange, options, ...props }) => (
  <select
    value={value ?? ""}
    onChange={(event) => onChange(event.target.value)}
    {...props}
  >
    {options.map((option) => {
      const item =
        typeof option === "string"
          ? { value: option, label: option }
          : option;

      return (
        <option key={item.value} value={item.value}>
          {item.label}
        </option>
      );
    })}
  </select>
);

/* =========================================
   VALIDATION
========================================= */

const isSectionValid = (sectionId, data) => {
  const section = data[sectionId];

  if (!section) return false;

  switch (sectionId) {
    case "basics":
      return Boolean(
        section.title.trim() &&
        section.description.trim() &&
        section.category &&
        section.eventType &&
        section.format
      );

    case "schedule":
      return Boolean(
        section.startDate &&
        section.endDate &&
        section.startTime &&
        section.endTime &&
        section.endDate >= section.startDate &&
        (section.isRecurring !== "yes" || section.recurrence)
      );

    case "location":
      if (data.basics.format === "online") {
        return Boolean(section.onlinePlatform);
      }

      if (data.basics.format === "hybrid") {
        return Boolean(
          section.venueName.trim() &&
          section.address.trim() &&
          section.city.trim() &&
          section.onlinePlatform
        );
      }

      return Boolean(
        section.venueName.trim() &&
        section.address.trim() &&
        section.city.trim()
      );

    case "organiser":
      return Boolean(
        section.name.trim() &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(section.email) &&
        section.phone.trim() &&
        section.organisationType &&
        (
          section.organisationType === "Individual organiser" ||
          section.organisationName.trim()
        )
      );

    case "registration": {
      if (section.registrationRequired === "no") return true;

      if (section.registrationMode === "external") {
        const validUrl = (value) => {
          try {
            const parsed = new URL(value);
            return ["http:", "https:"].includes(parsed.protocol);
          } catch {
            return false;
          }
        };
        return Boolean(
          section.externalRegistrationUrl.trim() &&
          validUrl(section.externalRegistrationUrl.trim())
        );
      }

      const attendeeFields = Array.isArray(section.attendeeFields)
        ? section.attendeeFields
        : [];
      if (!attendeeFields.includes("fullName") || !attendeeFields.includes("email")) {
        return false;
      }
      if (section.pricing === "paid") {
        return Boolean(
          section.ticketName.trim() &&
          section.ticketPrice !== "" &&
          Number(section.ticketPrice) > 0
        );
      }
      return true;
    }

    case "media":
      return true;

    case "policies":
      return Boolean(
        section.termsAccepted &&
        section.accuracyConfirmed &&
        section.permissionConfirmed
      );

    default:
      return false;
  }
};

/* =========================================
   SAFE FORM RESTORATION
========================================= */

const restoreForm = (savedData = {}) => {
  return Object.fromEntries(
    Object.entries(INITIAL_FORM).map(([section, defaults]) => [
      section,
      {
        ...defaults,
        ...(savedData[section] || {}),
      },
    ])
  );
};

/* =========================================
   MAIN COMPONENT
========================================= */

export default function Host() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [draftLoading, setDraftLoading] = useState(true);

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [touchedSections, setTouchedSections] = useState({});

  const [currentStep, setCurrentStep] = useState(0);
  const [eventId, setEventId] = useState("");

  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [searchParams] = useSearchParams();
  const [isEditing, setIsEditing] = useState(false);

  // Preserve moderation metadata while an owner edits an existing listing.
  const originalStatusRef = useRef("draft");
  const originalModerationStatusRef = useRef("not_submitted");
  const originalCreatedAtRef = useRef(null);
  const originalSubmittedAtRef = useRef(null);

  // Refs prevent autosave races and duplicate document creation.
  const eventIdRef = useRef("");
  const saveTimerRef = useRef(null);
  const savingRef = useRef(false);
  const dirtyRef = useRef(false);
  const readyRef = useRef(false);
  const formRef = useRef(formData);
  const touchedRef = useRef(touchedSections);
  const stepRef = useRef(currentStep);

  /* =========================================
     RESTORE EXISTING DRAFT
  ========================================= */

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return;

      setUser(currentUser || null);
      setAuthLoading(false);
      setDraftLoading(true);
      readyRef.current = false;

      if (!currentUser) {
        setDraftLoading(false);
        return;
      }

      try {
        const requestedEditId = searchParams.get("edit");

        if (requestedEditId) {
          // Edit mode: load precisely the event selected on Hosted Events.
          const eventRef = doc(db, "events", requestedEditId);
          const eventSnap = await getDoc(eventRef);

          if (!active) return;
          if (!eventSnap.exists()) {
            throw new Error("This event could not be found. It may have been removed.");
          }

          const selectedEvent = { id: eventSnap.id, ...eventSnap.data() };

          // Never allow an event ID in the URL to grant access to another user's event.
          if (selectedEvent.createdBy !== currentUser.uid) {
            throw new Error("You don't have permission to edit this event.");
          }

          const restoredForm = restoreForm(selectedEvent);
          const restoredTouched = selectedEvent.touchedSections || {};
          const restoredStep = Math.max(
            0,
            Math.min(Number(selectedEvent.currentStep) || 0, SECTIONS.length - 1)
          );

          setFormData(restoredForm);
          setTouchedSections(restoredTouched);
          setCurrentStep(restoredStep);
          setEventId(eventSnap.id);
          setIsEditing(true);

          formRef.current = restoredForm;
          touchedRef.current = restoredTouched;
          stepRef.current = restoredStep;
          eventIdRef.current = eventSnap.id;

          originalStatusRef.current = selectedEvent.status || "draft";
          originalModerationStatusRef.current =
            selectedEvent.moderationStatus || "not_submitted";
          originalCreatedAtRef.current = selectedEvent.createdAt || null;
          originalSubmittedAtRef.current = selectedEvent.submittedAt || null;

          dirtyRef.current = false;
          setSavedMessage("Existing event loaded. Your changes will update this event.");
          return;
        }

        // New host session: restore the latest draft only when no edit ID was requested.
        const draftsQuery = query(
          collection(db, "events"),
          where("createdBy", "==", currentUser.uid)
        );
        const snapshot = await getDocs(draftsQuery);
        if (!active) return;

        const drafts = snapshot.docs
          .map((item) => ({ id: item.id, ...item.data() }))
          .filter((item) => item.status === "draft")
          .sort((a, b) => {
            const dateA = a.updatedAt?.toMillis?.() || 0;
            const dateB = b.updatedAt?.toMillis?.() || 0;
            return dateB - dateA;
          });

        if (drafts.length > 0) {
          const latestDraft = drafts[0];
          const restoredForm = restoreForm(latestDraft);
          const restoredTouched = latestDraft.touchedSections || {};
          const restoredStep = Math.max(
            0,
            Math.min(Number(latestDraft.currentStep) || 0, SECTIONS.length - 1)
          );

          setFormData(restoredForm);
          setTouchedSections(restoredTouched);
          setCurrentStep(restoredStep);
          setEventId(latestDraft.id);
          formRef.current = restoredForm;
          touchedRef.current = restoredTouched;
          stepRef.current = restoredStep;
          eventIdRef.current = latestDraft.id;
          originalStatusRef.current = latestDraft.status || "draft";
          originalModerationStatusRef.current =
            latestDraft.moderationStatus || "not_submitted";
          originalCreatedAtRef.current = latestDraft.createdAt || null;
          originalSubmittedAtRef.current = latestDraft.submittedAt || null;
          dirtyRef.current = false;
          setSavedMessage("Your previous event draft has been restored.");
        } else {
          const initialForm = {
            ...INITIAL_FORM,
            organiser: {
              ...INITIAL_FORM.organiser,
              name: currentUser.displayName || "",
              email: currentUser.email || "",
            },
          };
          setFormData(initialForm);
          setTouchedSections({});
          setCurrentStep(0);
          setEventId("");
          setIsEditing(false);
          formRef.current = initialForm;
          touchedRef.current = {};
          stepRef.current = 0;
          eventIdRef.current = "";
          originalStatusRef.current = "draft";
          originalModerationStatusRef.current = "not_submitted";
          originalCreatedAtRef.current = null;
          originalSubmittedAtRef.current = null;
          dirtyRef.current = false;
        }
      } catch (loadError) {
        console.error("Event restoration failed:", loadError);
        if (active) setError(loadError.message || "We couldn't load this event.");
      } finally {
        if (active) {
          readyRef.current = true;
          setDraftLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [searchParams]);

  /* =========================================
     PROGRESS
  ========================================= */

  const completedSections = useMemo(
    () =>
      SECTIONS.filter(
        (section) =>
          Boolean(touchedSections[section.id]) &&
          isSectionValid(section.id, formData)
      ).length,
    [formData, touchedSections]
  );

  const progress = Math.round(
    (completedSections / SECTIONS.length) * 100
  );

  const activeSection = SECTIONS[currentStep];
  const ActiveIcon = activeSection.icon;

  /* =========================================
     FIRESTORE SAVE FUNCTION
  ========================================= */

  const saveToFirestore = useCallback(
    async (status = null, showMessage = true) => {
      if (!user) {
        setError("Please sign in to save your event.");
        return false;
      }

      // Avoid concurrent saves overwriting each other.
      if (savingRef.current) return false;

      savingRef.current = true;
      setSaving(true);
      setError("");

      try {
        const reference = eventIdRef.current
          ? doc(db, "events", eventIdRef.current)
          : doc(collection(db, "events"));

        const currentForm = formRef.current;
        const currentTouched = touchedRef.current;

        const completed = SECTIONS.filter(
          (section) =>
            Boolean(currentTouched[section.id]) &&
            isSectionValid(section.id, currentForm)
        ).length;

        const effectiveStatus = status || (
          eventIdRef.current ? originalStatusRef.current : "draft"
        );

        const payload = {
          eventId: reference.id,

          title: currentForm.basics.title.trim(),
          category: currentForm.basics.category,
          format: currentForm.basics.format,
          description: currentForm.basics.description.trim(),

          basics: currentForm.basics,
          schedule: currentForm.schedule,
          location: currentForm.location,

          organiser: {
            ...currentForm.organiser,
            uid: user.uid,
            email: currentForm.organiser.email || user.email || "",
          },

          registration: currentForm.registration,
          media: currentForm.media,
          policies: currentForm.policies,

          status: effectiveStatus,

          // Editing an existing event must not silently reset its review state.
          moderationStatus: eventIdRef.current
            ? originalModerationStatusRef.current
            : (effectiveStatus === "pending_review" ? "pending" : "not_submitted"),

          createdBy: user.uid,
          createdByEmail: user.email || "",

          currentStep: stepRef.current,
          completedSections: completed,
          totalSections: SECTIONS.length,
          touchedSections: currentTouched,

          ...(originalCreatedAtRef.current
            ? { createdAt: originalCreatedAtRef.current }
            : (!eventIdRef.current ? { createdAt: serverTimestamp() } : {})),

          updatedAt: serverTimestamp(),

          ...(originalSubmittedAtRef.current
            ? { submittedAt: originalSubmittedAtRef.current }
            : (effectiveStatus === "pending_review"
                ? { submittedAt: serverTimestamp() }
                : {})),
        };

        await setDoc(reference, payload, { merge: true });

        eventIdRef.current = reference.id;
        setEventId(reference.id);

        dirtyRef.current = false;

        if (showMessage) {
          setSavedMessage(
            effectiveStatus === "pending_review"
              ? "Your event has been submitted for review."
              : isEditing
                ? "Event changes saved successfully."
                : "Draft saved successfully."
          );
        }

        return true;
      } catch (saveError) {
        console.error("LocalLens event save failed:", saveError);

        setError(
          saveError?.message ||
            "We couldn't save your event. Please try again."
        );

        return false;
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
    },
    [user, isEditing]
  );

  /* =========================================
     AUTOMATIC SAVE
     Saves after 900ms without a new change.
  ========================================= */

  useEffect(() => {
    if (!user || !readyRef.current || !dirtyRef.current) return;

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(() => {
      saveToFirestore(isEditing ? null : "draft", false);
    }, 900);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [formData, touchedSections, currentStep, user, saveToFirestore]);

  /* =========================================
     UPDATE FIELD
  ========================================= */

  const updateField = (section, field, value) => {
    setFormData((previous) => {
      const updated = {
        ...previous,
        [section]: {
          ...previous[section],
          [field]: value,
        },
      };

      formRef.current = updated;
      return updated;
    });

    setTouchedSections((previous) => {
      const updated = {
        ...previous,
        [section]: true,
      };

      touchedRef.current = updated;
      return updated;
    });

    dirtyRef.current = true;

    setSavedMessage("");
    setError("");
  };

  /* =========================================
     SAVE DRAFT BUTTON
  ========================================= */

  const handleSaveDraft = async () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    await saveToFirestore(isEditing ? null : "draft");
  };

  /* =========================================
     NAVIGATION
  ========================================= */

  const handleNext = async () => {
    if (!isSectionValid(activeSection.id, formData)) {
      setError(
        "Please complete all required fields in this section before continuing."
      );
      return;
    }

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    const saved = await saveToFirestore(isEditing ? null : "draft");

    if (saved && currentStep < SECTIONS.length - 1) {
      const nextStep = currentStep + 1;

      setCurrentStep(nextStep);
      stepRef.current = nextStep;

      setError("");

      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      const previousStep = currentStep - 1;

      setCurrentStep(previousStep);
      stepRef.current = previousStep;

      setError("");
      setSavedMessage("");

      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  /* =========================================
     FINAL SUBMISSION
  ========================================= */

  const handleSubmit = async () => {
    const invalidSection = SECTIONS.find(
      (section) => !isSectionValid(section.id, formData)
    );

    if (invalidSection) {
      const index = SECTIONS.findIndex(
        (section) => section.id === invalidSection.id
      );

      setCurrentStep(index);
      stepRef.current = index;

      setError(
        `Please complete the required fields in "${invalidSection.title}".`
      );

      return;
    }

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    setSubmitting(true);

    // Save content first. Moderation state is changed only by the authenticated backend.
    const saved = await saveToFirestore(isEditing ? null : "draft");

    if (!saved) {
      setSubmitting(false);
      return;
    }

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Your session expired. Please sign in again.");

      const token = await currentUser.getIdToken();
      const apiBase = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");
      const response = await fetch(
        `${apiBase}/api/hosted-events/${encodeURIComponent(eventIdRef.current)}/submit`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) {
        throw new Error(result.message || "We couldn't submit this event for verification.");
      }

      originalStatusRef.current = "pending_review";
      originalModerationStatusRef.current = "verifying";
      originalSubmittedAtRef.current = new Date();
      setSubmitted(true);
      setSavedMessage("Your event has been sent for verification.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (submitError) {
      console.error("Hosted event submission failed:", submitError);
      setError(submitError.message || "Submission failed. Your saved event is still available as a draft.");
    } finally {
      setSubmitting(false);
    }
  };

  /* =========================================
     SECTION 1 - BASICS
  ========================================= */

  const renderBasics = () => {
    const data = formData.basics;

    return (
      <>
        <div className="host-form-grid">
          <Field label="Event title" required>
            <Input
              value={data.title}
              onChange={(v) => updateField("basics", "title", v)}
              placeholder="e.g. Bengaluru Tech Summit 2026"
              maxLength={100}
            />
          </Field>

          <Field label="Short tagline" recommended>
            <Input
              value={data.tagline}
              onChange={(v) => updateField("basics", "tagline", v)}
              placeholder="A short line that describes your event"
              maxLength={140}
            />
          </Field>

          <Field label="Event category" required>
            <Select
              value={data.category}
              onChange={(v) => updateField("basics", "category", v)}
              options={[
                { value: "", label: "Select a category" },
                ...categories,
              ]}
            />
          </Field>

          <Field label="Event type" required>
            <Select
              value={data.eventType}
              onChange={(v) => updateField("basics", "eventType", v)}
              options={[
                { value: "", label: "Select event type" },
                ...eventTypes,
              ]}
            />
          </Field>

          <Field label="Event format" required>
            <Select
              value={data.format}
              onChange={(v) => updateField("basics", "format", v)}
              options={[
                { value: "in_person", label: "In-person" },
                { value: "online", label: "Online" },
                { value: "hybrid", label: "Hybrid" },
              ]}
            />
          </Field>

          <Field label="Event language" recommended>
            <Select
              value={data.language}
              onChange={(v) => updateField("basics", "language", v)}
              options={[
                "English", "Kannada", "Hindi", "Tamil", "Telugu", "Other",
              ]}
            />
          </Field>

          <Field label="Target audience" recommended>
            <Select
              value={data.audience}
              onChange={(v) => updateField("basics", "audience", v)}
              options={[
                "Everyone", "Students", "College students",
                "Professionals", "Families", "Children",
                "Entrepreneurs", "Other",
              ]}
            />
          </Field>

          <Field label="Experience level" recommended>
            <Select
              value={data.experienceLevel}
              onChange={(v) =>
                updateField("basics", "experienceLevel", v)
              }
              options={[
                "All levels", "Beginner", "Intermediate", "Advanced",
              ]}
            />
          </Field>
        </div>

        <Field
          label="Full event description"
          required
          hint="Explain what the event is about, what attendees can expect and why they should attend."
        >
          <TextArea
            value={data.description}
            onChange={(v) => updateField("basics", "description", v)}
            placeholder="Tell people about your event..."
            rows={6}
            maxLength={5000}
          />
          <div className="host-character-count">
            {data.description.length}/5000
          </div>
        </Field>

        <Field label="Event tags" recommended>
          <Input
            value={data.tags}
            onChange={(v) => updateField("basics", "tags", v)}
            placeholder="AI, networking, students, technology"
          />
        </Field>
      </>
    );
  };

  /* =========================================
     SECTION 2 - SCHEDULE
  ========================================= */

  const renderSchedule = () => {
    const data = formData.schedule;

    return (
      <div className="host-form-grid">
        <Field label="Event start date" required>
          <Input
            type="date"
            value={data.startDate}
            onChange={(v) => updateField("schedule", "startDate", v)}
          />
        </Field>

        <Field label="Event end date" required>
          <Input
            type="date"
            min={data.startDate || undefined}
            value={data.endDate}
            onChange={(v) => updateField("schedule", "endDate", v)}
          />
        </Field>

        <Field label="Start time" required>
          <Input
            type="time"
            value={data.startTime}
            onChange={(v) => updateField("schedule", "startTime", v)}
          />
        </Field>

        <Field label="End time" required>
          <Input
            type="time"
            value={data.endTime}
            onChange={(v) => updateField("schedule", "endTime", v)}
          />
        </Field>

        <Field label="Time zone" required>
          <Select
            value={data.timezone}
            onChange={(v) => updateField("schedule", "timezone", v)}
            options={[
              {
                value: "Asia/Kolkata",
                label: "India Standard Time (IST)",
              },
              { value: "UTC", label: "UTC" },
            ]}
          />
        </Field>

        <Field label="Is this a recurring event?" recommended>
          <Select
            value={data.isRecurring}
            onChange={(v) => updateField("schedule", "isRecurring", v)}
            options={[
              { value: "no", label: "No, one-time event" },
              { value: "yes", label: "Yes, recurring event" },
            ]}
          />
        </Field>

        {data.isRecurring === "yes" && (
          <Field label="Recurrence frequency" required>
            <Select
              value={data.recurrence}
              onChange={(v) => updateField("schedule", "recurrence", v)}
              options={[
                { value: "", label: "Select frequency" },
                "Daily", "Weekly", "Monthly",
              ]}
            />
          </Field>
        )}

        <Field label="Registration opens" recommended>
          <Input
            type="datetime-local"
            value={data.registrationStart}
            onChange={(v) =>
              updateField("schedule", "registrationStart", v)
            }
          />
        </Field>

        <Field label="Registration closes" recommended>
          <Input
            type="datetime-local"
            value={data.registrationEnd}
            onChange={(v) =>
              updateField("schedule", "registrationEnd", v)
            }
          />
        </Field>
      </div>
    );
  };

  /* =========================================
     SECTION 3 - LOCATION
  ========================================= */

  const renderLocation = () => {
    const data = formData.location;
    const format = formData.basics.format;

    return (
      <>
        {(format === "in_person" || format === "hybrid") && (
          <>
            <div className="host-subsection-title">
              <MapPin size={17} />
              <h3>Venue details</h3>
            </div>

            <div className="host-form-grid">
              <Field label="Venue name" required>
                <Input
                  value={data.venueName}
                  onChange={(v) => updateField("location", "venueName", v)}
                  placeholder="e.g. RNS Institute of Technology"
                />
              </Field>

              <Field label="Area / locality" recommended>
                <Input
                  value={data.area}
                  onChange={(v) => updateField("location", "area", v)}
                  placeholder="e.g. RR Nagar"
                />
              </Field>

              <Field label="Complete address" required>
                <Input
                  value={data.address}
                  onChange={(v) => updateField("location", "address", v)}
                  placeholder="Street, building, landmark..."
                />
              </Field>

              <Field label="City" required>
                <Input
                  value={data.city}
                  onChange={(v) => updateField("location", "city", v)}
                />
              </Field>

              <Field label="State" recommended>
                <Input
                  value={data.state}
                  onChange={(v) => updateField("location", "state", v)}
                />
              </Field>

              <Field label="Country" required>
                <Input
                  value={data.country}
                  onChange={(v) => updateField("location", "country", v)}
                />
              </Field>

              <Field label="PIN code" recommended>
                <Input
                  value={data.pincode}
                  onChange={(v) => updateField("location", "pincode", v)}
                  placeholder="560098"
                />
              </Field>

              <Field label="Google Maps link" recommended>
                <Input
                  type="url"
                  value={data.mapsUrl}
                  onChange={(v) => updateField("location", "mapsUrl", v)}
                  placeholder="https://maps.google.com/..."
                />
              </Field>

              <Field label="Parking availability" recommended>
                <Select
                  value={data.parking}
                  onChange={(v) => updateField("location", "parking", v)}
                  options={[
                    { value: "", label: "Select an option" },
                    "Available", "Not available", "Limited parking",
                  ]}
                />
              </Field>

              <Field label="Accessibility facilities" recommended>
                <Select
                  value={data.accessibility}
                  onChange={(v) =>
                    updateField("location", "accessibility", v)
                  }
                  options={[
                    { value: "", label: "Select an option" },
                    "Wheelchair accessible",
                    "Partially accessible",
                    "Not available",
                    "Contact organiser",
                  ]}
                />
              </Field>
            </div>
          </>
        )}

        {(format === "online" || format === "hybrid") && (
          <>
            <div className="host-subsection-title host-subsection-spaced">
              <WandSparkles size={17} />
              <h3>Online attendance</h3>
            </div>

            <div className="host-form-grid">
              <Field label="Online platform" required>
                <Select
                  value={data.onlinePlatform}
                  onChange={(v) =>
                    updateField("location", "onlinePlatform", v)
                  }
                  options={[
                    { value: "", label: "Select a platform" },
                    "Zoom",
                    "Google Meet",
                    "Microsoft Teams",
                    "YouTube Live",
                    "Other",
                  ]}
                />
              </Field>

              <Field label="Meeting / joining URL" recommended>
                <Input
                  type="url"
                  value={data.meetingUrl}
                  onChange={(v) => updateField("location", "meetingUrl", v)}
                  placeholder="https://..."
                />
              </Field>
            </div>

            <Field label="Joining instructions" recommended>
              <TextArea
                value={data.joiningInstructions}
                onChange={(v) =>
                  updateField("location", "joiningInstructions", v)
                }
                placeholder="Explain how attendees can join..."
                rows={3}
              />
            </Field>
          </>
        )}
      </>
    );
  };

  /* =========================================
     SECTION 4 - ORGANISER
  ========================================= */

  const renderOrganiser = () => {
    const data = formData.organiser;

    return (
      <>
        <div className="host-info-note">
          <ShieldCheck size={18} />
          <p>
            These details help attendees and the LocalLens team identify who
            is responsible for the event. Your account email is prefilled.
          </p>
        </div>

        <div className="host-form-grid">
          <Field label="Organiser full name" required>
            <Input
              value={data.name}
              onChange={(v) => updateField("organiser", "name", v)}
              placeholder="Your full name"
            />
          </Field>

          <Field label="Contact email" required>
            <Input
              type="email"
              value={data.email}
              onChange={(v) => updateField("organiser", "email", v)}
              placeholder="name@example.com"
            />
          </Field>

          <Field label="Phone number" required>
            <Input
              type="tel"
              value={data.phone}
              onChange={(v) => updateField("organiser", "phone", v)}
              placeholder="+91 98765 43210"
            />
          </Field>

          <Field label="WhatsApp number" recommended>
            <Input
              type="tel"
              value={data.whatsapp}
              onChange={(v) => updateField("organiser", "whatsapp", v)}
              placeholder="+91 98765 43210"
            />
          </Field>

          <Field label="Organisation type" required>
            <Select
              value={data.organisationType}
              onChange={(v) =>
                updateField("organiser", "organisationType", v)
              }
              options={[
                "Individual organiser",
                "Student",
                "College / University",
                "Student club",
                "Registered company",
                "Startup",
                "NGO / Non-profit",
                "Government organisation",
                "Event management company",
                "Community group",
                "Other",
              ]}
            />
          </Field>

          {data.organisationType !== "Individual organiser" && (
            <Field label="Organisation name" required>
              <Input
                value={data.organisationName}
                onChange={(v) =>
                  updateField("organiser", "organisationName", v)
                }
                placeholder="Organisation / institution name"
              />
            </Field>
          )}

          <Field label="Your role / designation" recommended>
            <Input
              value={data.designation}
              onChange={(v) => updateField("organiser", "designation", v)}
              placeholder="e.g. Event coordinator"
            />
          </Field>

          <Field label="Organisation website" recommended>
            <Input
              type="url"
              value={data.website}
              onChange={(v) => updateField("organiser", "website", v)}
              placeholder="https://..."
            />
          </Field>

          <Field label="Instagram profile" recommended>
            <Input
              type="url"
              value={data.instagram}
              onChange={(v) => updateField("organiser", "instagram", v)}
              placeholder="https://instagram.com/..."
            />
          </Field>

          <Field label="LinkedIn profile" recommended>
            <Input
              type="url"
              value={data.linkedin}
              onChange={(v) => updateField("organiser", "linkedin", v)}
              placeholder="https://linkedin.com/..."
            />
          </Field>
        </div>

        <Field label="About the organisation" recommended>
          <TextArea
            value={data.organisationDescription}
            onChange={(v) =>
              updateField("organiser", "organisationDescription", v)
            }
            placeholder="Briefly introduce your organisation..."
            rows={4}
          />
        </Field>
      </>
    );
  };

  /* =========================================
     SECTION 5 - REGISTRATION
  ========================================= */

  const renderRegistration = () => {
    const data = formData.registration;
    const platformFields = [
      { value: "fullName", label: "Full name", required: true, description: "Registrant's first and last name." },
      { value: "email", label: "Email address", required: true, description: "For confirmation and event updates." },
      { value: "phone", label: "Phone number", description: "Contact the attendee if needed." },
      { value: "college", label: "College / institution", description: "Useful for student events." },
      { value: "designation", label: "Role / designation", description: "Student, developer, founder, etc." },
      { value: "age", label: "Age range", description: "Avoid collecting full date of birth unless essential." },
      { value: "city", label: "City", description: "Understand where attendees are travelling from." },
      { value: "github", label: "GitHub profile", description: "Useful for hackathons and developer events." },
      { value: "linkedin", label: "LinkedIn profile", description: "Optional professional profile." },
      { value: "dietary", label: "Dietary requirements", description: "Only if food is provided." },
      { value: "accessibility", label: "Accessibility requirements", description: "Help arrange reasonable accommodations." },
    ];
    const selectedFields = Array.isArray(data.attendeeFields)
      ? data.attendeeFields
      : ["fullName", "email"];

    const toggleAttendeeField = (field, checked) => {
      const next = checked
        ? [...new Set([...selectedFields, field])]
        : selectedFields.filter((item) => item !== field);
      updateField("registration", "attendeeFields", next);
    };

    const updateQuestion = (index, value) => {
      const questions = [...(data.customQuestions || [])];
      questions[index] = value;
      updateField("registration", "customQuestions", questions);
    };

    return (
      <>
        <div className="host-info-note">
          <Ticket size={18} />
          <p>
            Choose how attendees will register. LocalLens can collect registrations on the platform,
            or you can send people to an external registration website. These settings define the
            attendee form; the attendee's answers are collected later when they register.
          </p>
        </div>

        <div className="host-form-grid">
          <Field label="Is registration required?" required>
            <Select
              value={data.registrationRequired}
              onChange={(v) => updateField("registration", "registrationRequired", v)}
              options={[
                { value: "yes", label: "Yes, registration is required" },
                { value: "no", label: "No, open entry / walk-ins" },
              ]}
            />
          </Field>
        </div>

        {data.registrationRequired === "no" ? (
          <div className="host-info-note host-registration-note">
            <CheckCircle2 size={18} />
            <p>
              No registration form will be shown. Attendees can view the event details and attend
              directly. Add entry instructions in the event description or policies if needed.
            </p>
          </div>
        ) : (
          <>
            <div className="host-registration-choice">
              <label className={`host-registration-option ${data.registrationMode === "platform" ? "selected" : ""}`}>
                <input
                  type="radio"
                  name="registrationMode"
                  value="platform"
                  checked={data.registrationMode === "platform"}
                  onChange={() => updateField("registration", "registrationMode", "platform")}
                />
                <span className="host-registration-option-copy">
                  <strong>Register on LocalLens</strong>
                  <small>Attendees fill in a form on your event page. Registrations are stored in LocalLens.</small>
                </span>
              </label>
              <label className={`host-registration-option ${data.registrationMode === "external" ? "selected" : ""}`}>
                <input
                  type="radio"
                  name="registrationMode"
                  value="external"
                  checked={data.registrationMode === "external"}
                  onChange={() => updateField("registration", "registrationMode", "external")}
                />
                <span className="host-registration-option-copy">
                  <strong>Use an external registration website</strong>
                  <small>Send attendees to Google Forms, Unstop, Eventbrite, a college portal, or your own website.</small>
                </span>
              </label>
            </div>

            {data.registrationMode === "external" ? (
              <>
                <div className="host-form-grid">
                  <Field label="Registration website / platform" recommended>
                    <Input
                      value={data.externalPlatformName}
                      onChange={(v) => updateField("registration", "externalPlatformName", v)}
                      placeholder="e.g. Unstop, Google Forms, Eventbrite"
                    />
                  </Field>
                  <Field label="External registration URL" required hint="A valid HTTPS or HTTP link is required when external registration is selected.">
                    <Input
                      type="url"
                      value={data.externalRegistrationUrl}
                      onChange={(v) => updateField("registration", "externalRegistrationUrl", v)}
                      placeholder="https://..."
                    />
                  </Field>
                  <Field label="Registration fee" required>
                    <Select
                      value={data.pricing}
                      onChange={(v) => updateField("registration", "pricing", v)}
                      options={[{ value: "free", label: "Free" }, { value: "paid", label: "Paid" }]}
                    />
                  </Field>
                  <Field label="Maximum attendee capacity" recommended>
                    <Input type="number" min="1" value={data.capacity} onChange={(v) => updateField("registration", "capacity", v)} placeholder="e.g. 200" />
                  </Field>
                  {data.pricing === "paid" && (
                    <>
                      <Field label="Displayed ticket name" required>
                        <Input value={data.ticketName} onChange={(v) => updateField("registration", "ticketName", v)} placeholder="General Admission" />
                      </Field>
                      <Field label="Displayed ticket price (INR)" required>
                        <Input type="number" min="1" value={data.ticketPrice} onChange={(v) => updateField("registration", "ticketPrice", v)} placeholder="e.g. 499" />
                      </Field>
                    </>
                  )}
                </div>
                <Field label="Instructions for external registration" recommended>
                  <TextArea value={data.registrationInstructions} onChange={(v) => updateField("registration", "registrationInstructions", v)} placeholder="Explain the steps, deadlines, payment instructions, or documents attendees need." rows={4} />
                </Field>
                <div className="host-info-note host-registration-note">
                  <ShieldCheck size={18} />
                  <p>Attendee details and payments are handled by the external provider. LocalLens will display your link and will not store the external form responses.</p>
                </div>
              </>
            ) : (
              <>
                <div className="host-subsection-title host-subsection-spaced"><Ticket size={17} /><h3>Registration settings</h3></div>
                <div className="host-form-grid">
                  <Field label="Registration fee" required>
                    <Select value={data.pricing} onChange={(v) => updateField("registration", "pricing", v)} options={[{ value: "free", label: "Free registration" }, { value: "paid", label: "Paid tickets" }]} />
                  </Field>
                  <Field label="Maximum attendee capacity" recommended hint="Leave blank if there is no fixed limit.">
                    <Input type="number" min="1" value={data.capacity} onChange={(v) => updateField("registration", "capacity", v)} placeholder="e.g. 200" />
                  </Field>
                  <Field label="Registration approval" required>
                    <Select value={data.approval} onChange={(v) => updateField("registration", "approval", v)} options={[{ value: "automatic", label: "Automatic confirmation" }, { value: "manual", label: "I will approve registrations" }]} />
                  </Field>
                  <Field label="Enable waitlist" recommended>
                    <Select value={data.waitlist} onChange={(v) => updateField("registration", "waitlist", v)} options={[{ value: "no", label: "No" }, { value: "yes", label: "Yes, allow a waitlist" }]} />
                  </Field>
                  <Field label="Allow group registration" recommended>
                    <Select value={data.groupRegistration} onChange={(v) => updateField("registration", "groupRegistration", v)} options={[{ value: "no", label: "No" }, { value: "yes", label: "Yes" }]} />
                  </Field>
                  {data.pricing === "paid" && (
                    <>
                      <Field label="Ticket name" required><Input value={data.ticketName} onChange={(v) => updateField("registration", "ticketName", v)} placeholder="General Admission" /></Field>
                      <Field label="Ticket price (INR)" required><Input type="number" min="1" value={data.ticketPrice} onChange={(v) => updateField("registration", "ticketPrice", v)} placeholder="e.g. 499" /></Field>
                      <Field label="Number of tickets available" recommended><Input type="number" min="1" value={data.ticketQuantity} onChange={(v) => updateField("registration", "ticketQuantity", v)} placeholder="e.g. 100" /></Field>
                    </>
                  )}
                </div>

                <div className="host-subsection-title host-subsection-spaced"><UserRound size={17} /><h3>What should attendees provide?</h3></div>
                <p className="host-registration-explainer">Choose the details to request on the LocalLens registration form. Full name and email are always required so we can identify the registration and send confirmation.</p>
                <div className="host-attendee-fields">
                  {platformFields.map((field) => (
                    <label className={`host-attendee-field ${field.required ? "locked" : ""}`} key={field.value}>
                      <input type="checkbox" checked={selectedFields.includes(field.value)} disabled={field.required} onChange={(e) => toggleAttendeeField(field.value, e.target.checked)} />
                      <span><strong>{field.label}{field.required ? " · Required" : ""}</strong><small>{field.description}</small></span>
                    </label>
                  ))}
                </div>

                <Field label="Ask additional questions" recommended hint="Add up to 5 short questions. Keep them relevant to event participation.">
                  <div className="host-custom-questions">
                    {(data.customQuestions || []).map((question, index) => (
                      <div className="host-custom-question-row" key={index}>
                        <Input value={question} onChange={(v) => updateQuestion(index, v)} placeholder={`Question ${index + 1}`} maxLength={160} />
                        <button type="button" className="host-remove-question" onClick={() => updateField("registration", "customQuestions", data.customQuestions.filter((_, i) => i !== index))}>Remove</button>
                      </div>
                    ))}
                    {(data.customQuestions || []).length < 5 && (
                      <button type="button" className="host-add-question" onClick={() => updateField("registration", "customQuestions", [...(data.customQuestions || []), ""])}>+ Add a question</button>
                    )}
                  </div>
                </Field>

                <div className="host-form-grid">
                  <Field label="Collect emergency contact?" recommended>
                    <Select value={data.collectEmergencyContact ? "yes" : "no"} onChange={(v) => updateField("registration", "collectEmergencyContact", v === "yes")} options={[{ value: "no", label: "No" }, { value: "yes", label: "Yes, ask for emergency contact" }]} />
                  </Field>
                  <Field label="Registration confirmation message" recommended>
                    <Input value={data.confirmationMessage} onChange={(v) => updateField("registration", "confirmationMessage", v)} maxLength={240} placeholder="Your registration is confirmed..." />
                  </Field>
                </div>
                <Field label="Instructions shown to attendees" recommended>
                  <TextArea value={data.registrationInstructions} onChange={(v) => updateField("registration", "registrationInstructions", v)} placeholder="Tell attendees what to bring, ID requirements, check-in details, etc." rows={3} />
                </Field>
                <label className="host-check-row host-registration-terms-toggle">
                  <input type="checkbox" checked={Boolean(data.requireTermsAcceptance)} onChange={(e) => updateField("registration", "requireTermsAcceptance", e.target.checked)} />
                  <span>Require attendees to accept event-specific terms before registering.</span>
                </label>
                {data.requireTermsAcceptance && (
                  <Field label="Terms / consent text shown on registration" recommended>
                    <TextArea value={data.attendeeTerms} onChange={(v) => updateField("registration", "attendeeTerms", v)} placeholder="I agree to follow the event rules and understand the organiser's cancellation policy..." rows={3} />
                  </Field>
                )}
                <div className="host-info-note host-registration-note">
                  <ShieldCheck size={18} />
                  <p>Collect only information you genuinely need to run the event. Attendee responses should be private to the organiser and authorised LocalLens systems, not publicly displayed on the event page.</p>
                </div>
              </>
            )}
          </>
        )}
      </>
    );
  };

  /* =========================================
     SECTION 6 - MEDIA
  ========================================= */

  const renderMedia = () => {
    const data = formData.media;

    return (
      <>
        <div className="host-info-note">
          <Image size={18} />
          <p>
            Media is recommended, not mandatory. Add a cover image to make
            your event more attractive in LocalLens discovery.
          </p>
        </div>

        <div className="host-form-grid">
          <Field label="Event cover image URL" recommended>
            <Input
              type="url"
              value={data.coverImageUrl}
              onChange={(v) =>
                updateField("media", "coverImageUrl", v)
              }
              placeholder="https://..."
            />
          </Field>

          <Field label="Promotional poster URL" recommended>
            <Input
              type="url"
              value={data.posterUrl}
              onChange={(v) => updateField("media", "posterUrl", v)}
              placeholder="https://..."
            />
          </Field>

          <Field label="Event brochure PDF URL" recommended>
            <Input
              type="url"
              value={data.brochureUrl}
              onChange={(v) => updateField("media", "brochureUrl", v)}
              placeholder="https://..."
            />
          </Field>

          <Field label="Promotional video URL" recommended>
            <Input
              type="url"
              value={data.promotionalVideoUrl}
              onChange={(v) =>
                updateField("media", "promotionalVideoUrl", v)
              }
              placeholder="YouTube or other video link"
            />
          </Field>

          <Field label="Event website" recommended>
            <Input
              type="url"
              value={data.eventWebsite}
              onChange={(v) => updateField("media", "eventWebsite", v)}
              placeholder="https://..."
            />
          </Field>

          <Field label="Instagram event link" recommended>
            <Input
              type="url"
              value={data.instagram}
              onChange={(v) => updateField("media", "instagram", v)}
              placeholder="https://instagram.com/..."
            />
          </Field>

          <Field label="LinkedIn event link" recommended>
            <Input
              type="url"
              value={data.linkedin}
              onChange={(v) => updateField("media", "linkedin", v)}
              placeholder="https://linkedin.com/..."
            />
          </Field>
        </div>

        <Field label="Gallery image URLs" recommended>
          <TextArea
            value={data.galleryUrls}
            onChange={(v) => updateField("media", "galleryUrls", v)}
            placeholder="https://image1.jpg, https://image2.jpg"
            rows={3}
          />
        </Field>

        {data.coverImageUrl && (
          <div className="host-image-preview">
            <span>Cover image preview</span>
            <img
              src={data.coverImageUrl}
              alt="Event cover preview"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          </div>
        )}
      </>
    );
  };

  /* =========================================
     SECTION 7 - POLICIES
  ========================================= */

  const renderPolicies = () => {
    const data = formData.policies;

    return (
      <>
        <div className="host-form-grid">
          <Field label="Age restriction" required>
            <Select
              value={data.ageRestriction}
              onChange={(v) =>
                updateField("policies", "ageRestriction", v)
              }
              options={[
                "All ages",
                "18+",
                "16+",
                "21+",
                "Children with guardians",
                "Other",
              ]}
            />
          </Field>

          <Field label="Emergency contact person" recommended>
            <Input
              value={data.emergencyContactName}
              onChange={(v) =>
                updateField("policies", "emergencyContactName", v)
              }
              placeholder="Contact person name"
            />
          </Field>

          <Field label="Emergency contact number" recommended>
            <Input
              type="tel"
              value={data.emergencyContactPhone}
              onChange={(v) =>
                updateField("policies", "emergencyContactPhone", v)
              }
              placeholder="+91..."
            />
          </Field>
        </div>

        <Field label="Cancellation policy" recommended>
          <TextArea
            value={data.cancellationPolicy}
            onChange={(v) =>
              updateField("policies", "cancellationPolicy", v)
            }
            placeholder="Explain what happens if the event is cancelled..."
            rows={3}
          />
        </Field>

        <Field label="Code of conduct" recommended>
          <TextArea
            value={data.codeOfConduct}
            onChange={(v) =>
              updateField("policies", "codeOfConduct", v)
            }
            placeholder="Mention expected attendee behaviour and event rules..."
            rows={3}
          />
        </Field>

        <Field label="Accessibility information" recommended>
          <TextArea
            value={data.accessibilityNotes}
            onChange={(v) =>
              updateField("policies", "accessibilityNotes", v)
            }
            placeholder="Mention any accessibility arrangements..."
            rows={3}
          />
        </Field>

        <div className="host-declaration">
          <h3>Before you submit</h3>
          <p>
            Please confirm the following declarations. These are required
            before your event can be sent for review.
          </p>

          <label className="host-check-row">
            <input
              type="checkbox"
              checked={data.accuracyConfirmed}
              onChange={(e) =>
                updateField(
                  "policies",
                  "accuracyConfirmed",
                  e.target.checked
                )
              }
            />
            <span>
              I confirm that the information provided about this event is
              accurate.
            </span>
          </label>

          <label className="host-check-row">
            <input
              type="checkbox"
              checked={data.permissionConfirmed}
              onChange={(e) =>
                updateField(
                  "policies",
                  "permissionConfirmed",
                  e.target.checked
                )
              }
            />
            <span>
              I confirm that I am authorised to organise this event and use
              the submitted promotional material.
            </span>
          </label>

          <label className="host-check-row">
            <input
              type="checkbox"
              checked={data.termsAccepted}
              onChange={(e) =>
                updateField(
                  "policies",
                  "termsAccepted",
                  e.target.checked
                )
              }
            />
            <span>
              I agree to the LocalLens event submission guidelines and
              understand that my event will be reviewed before publication.
            </span>
          </label>
        </div>
      </>
    );
  };

  const renderCurrentSection = () => {
    switch (activeSection.id) {
      case "basics":
        return renderBasics();
      case "schedule":
        return renderSchedule();
      case "location":
        return renderLocation();
      case "organiser":
        return renderOrganiser();
      case "registration":
        return renderRegistration();
      case "media":
        return renderMedia();
      case "policies":
        return renderPolicies();
      default:
        return null;
    }
  };

  /* =========================================
     LOADING
  ========================================= */

  if (authLoading || draftLoading) {
    return (
      <div className="host-page">
        <DashboardNavbar />
        <div className="host-loading">
          <LoaderCircle className="host-spinner" size={30} />
          <p>
            {authLoading
              ? "Preparing your event workspace..."
              : searchParams.get("edit")
                ? "Loading the event you selected..."
                : "Restoring your saved event draft..."}
          </p>
        </div>
      </div>
    );
  }

  /* =========================================
     AUTH REQUIRED
  ========================================= */

  if (!user) {
    return (
      <div className="host-page">
        <DashboardNavbar />
        <div className="host-auth-message">
          <UserRound size={36} />
          <h2>Sign in to host an event</h2>
          <p>You need a LocalLens account to submit and manage an event.</p>
          <Link to="/login" className="host-primary-button">
            Sign in <ArrowRight size={17} />
          </Link>
        </div>
      </div>
    );
  }

  /* =========================================
     SUBMISSION SUCCESS
  ========================================= */

  if (submitted) {
    return (
      <div className="host-page">
        <DashboardNavbar />

        <main className="host-success">
          <div className="host-success-icon">
            <CheckCircle2 size={42} />
          </div>

          <span className="host-eyebrow">SUBMISSION RECEIVED</span>
          <h1>Your event is in review!</h1>

          <p>
            Thanks for bringing something new to your community. Your event
            has been saved and sent to the LocalLens moderation team.
          </p>

          <div className="host-success-id">
            <span>YOUR EVENT ID</span>
            <strong>{eventId}</strong>
          </div>

          <div className="host-success-actions">
            <Link to="/events" className="host-primary-button">
              Explore events <ArrowRight size={17} />
            </Link>

            <Link to="/dashboard" className="host-secondary-button">
              Back to dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  /* =========================================
     MAIN HOST PAGE
  ========================================= */

  return (
    <div className="host-page">
      <DashboardNavbar />

      <main className="host-main">
        <div className="host-page-heading">
          <div>
            <span className="host-eyebrow">
              COMMUNITY CONTRIBUTION
            </span>

            <h1>{isEditing ? "Edit your event" : "Host an event"}</h1>

            <p>
              {isEditing
                ? "Update your event and submit the latest version for a fresh verification."
                : "Share something happening in your community. We'll help you bring it to the LocalLens audience."}
            </p>
          </div>

          <button
            type="button"
            className="host-save-button"
            onClick={handleSaveDraft}
            disabled={saving}
          >
            {saving ? (
              <LoaderCircle size={17} className="host-spinner" />
            ) : (
              <Save size={17} />
            )}
            {isEditing ? "Save changes" : "Save draft"}
          </button>
        </div>

        {/* PROGRESS */}

        <section className="host-progress-card">
          <div className="host-progress-top">
            <div>
              <span className="host-progress-kicker">YOUR PROGRESS</span>
              <h2>
                {completedSections} of {SECTIONS.length} sections completed
              </h2>
            </div>

            <strong>{progress}%</strong>
          </div>

          <div
            className="host-progress-track"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Event form completion"
          >
            <span style={{ width: `${progress}%` }} />
          </div>

          <div className="host-progress-foot">
            <span>
              {completedSections === SECTIONS.length
                ? "All sections completed"
                : "Complete each section to submit your event"}
            </span>

            <span>{SECTIONS.length - completedSections} remaining</span>
          </div>
        </section>

        {/* WORKSPACE */}

        <div className="host-workspace">
          <aside className="host-sidebar">
            <span className="host-sidebar-label">EVENT SETUP</span>

            {SECTIONS.map((section, index) => {
              const Icon = section.icon;
              const isActive = currentStep === index;

              const isComplete =
                Boolean(touchedSections[section.id]) &&
                isSectionValid(section.id, formData);

              const isInProgress =
                Boolean(touchedSections[section.id]) &&
                !isComplete;

              return (
                <button
                  type="button"
                  key={section.id}
                  className={`host-step-item ${
                    isActive ? "active" : ""
                  } ${isComplete ? "complete" : ""}`}
                  onClick={() => {
                    setCurrentStep(index);
                    stepRef.current = index;
                    setError("");
                    setSavedMessage("");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <span className="host-step-icon">
                    {isComplete ? <Check size={17} /> : <Icon size={17} />}
                  </span>

                  <span className="host-step-copy">
                    <strong>{section.title}</strong>
                    <small>
                      {isComplete
                        ? "Completed"
                        : isInProgress
                          ? "In progress"
                          : `Section ${index + 1}`}
                    </small>
                  </span>

                  <ChevronRight
                    size={16}
                    className="host-step-arrow"
                  />
                </button>
              );
            })}

            <div className="host-sidebar-note">
              <ShieldCheck size={18} />
              <p>
                Your event will be reviewed by LocalLens before it becomes
                publicly visible.
              </p>
            </div>
          </aside>

          <section className="host-form-card">
            <div className="host-form-heading">
              <div className="host-form-heading-icon">
                <ActiveIcon size={22} />
              </div>

              <div>
                <span className="host-section-number">
                  SECTION {currentStep + 1} OF {SECTIONS.length}
                </span>
                <h2>{activeSection.title}</h2>
                <p>{activeSection.description}</p>
              </div>
            </div>

            <div className="host-field-legend">
              <span><i className="legend-required" /> Required</span>
              <span><i className="legend-recommended" /> Recommended</span>
              <span><i className="legend-optional" /> Optional</span>
            </div>

            <div className="host-form-content">
              {renderCurrentSection()}
            </div>

            {error && (
              <div className="host-error-message">
                <X size={17} />
                {error}
              </div>
            )}

            {savedMessage && (
              <div className="host-saved-message">
                <CheckCircle2 size={17} />
                {savedMessage}
              </div>
            )}

            <div className="host-form-footer">
              <button
                type="button"
                className="host-secondary-button"
                onClick={handleBack}
                disabled={currentStep === 0 || saving}
              >
                <ArrowLeft size={17} />
                Back
              </button>

              <div className="host-footer-right">
                <span className="host-save-hint">
                  {saving
                    ? "Saving your changes..."
                    : eventId
                      ? `Event ID: ${eventId.slice(0, 8)}...`
                      : "Changes are saved automatically"}
                </span>

                {currentStep < SECTIONS.length - 1 ? (
                  <button
                    type="button"
                    className="host-primary-button"
                    onClick={handleNext}
                    disabled={saving}
                  >
                    {saving ? (
                      <>
                        <LoaderCircle
                          size={17}
                          className="host-spinner"
                        />
                        Saving...
                      </>
                    ) : (
                      <>
                        Save & continue
                        <ArrowRight size={17} />
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="host-primary-button"
                    onClick={handleSubmit}
                    disabled={saving || submitting}
                  >
                    {saving || submitting ? (
                      <>
                        <LoaderCircle
                          size={17}
                          className="host-spinner"
                        />
                        Submitting...
                      </>
                    ) : (
                      <>
                        {isEditing ? "Save & resubmit for review" : "Submit for review"}
                        <ArrowRight size={17} />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>

        <footer className="host-footer">
          <span>Made for curious minds.</span>
          <span>
            LocalLens <i>•</i> Discover more.
          </span>
        </footer>
      </main>
    </div>
  );
}
