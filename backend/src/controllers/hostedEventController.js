import { randomUUID } from "node:crypto";
import { db, default as admin } from "../config/firebase.js";

const events = db.collection("events");
const jobs = db.collection("eventVerificationJobs");

export async function submitHostedEvent(req, res) {
  try {
    const ownerUid = req.user?.uid || req.user?.user_id || req.auth?.uid;
    if (!ownerUid) return res.status(401).json({ success: false, message: "Authentication required." });

    const eventId = String(req.params.eventId || "").trim();
    if (!eventId || eventId.length > 150) {
      return res.status(400).json({ success: false, message: "Invalid event ID." });
    }

    const eventRef = events.doc(eventId);
    const requestId = randomUUID();
    const jobRef = jobs.doc();
    const now = admin.firestore.FieldValue.serverTimestamp();

    await db.runTransaction(async tx => {
      const snap = await tx.get(eventRef);
      if (!snap.exists) {
        const error = new Error("Event not found.");
        error.status = 404;
        throw error;
      }
      const event = snap.data();
      if (event.createdBy !== ownerUid) {
        const error = new Error("You do not have permission to submit this event.");
        error.status = 403;
        throw error;
      }
      if (!event.basics || !event.schedule || !event.organiser) {
        const error = new Error("Complete the event details before submitting.");
        error.status = 400;
        throw error;
      }

      const revision = Number(event.contentRevision || 0) + 1;
      tx.update(eventRef, {
        status: "pending_review",
        moderationStatus: "verifying",
        verificationRequestId: requestId,
        contentRevision: revision,
        submittedAt: now,
        updatedAt: now,
        verification: {
          provider: "queue",
          jobStatus: "queued",
          decision: "review",
          confidence: 0,
          reasons: ["Your latest submission is queued for automated verification."],
          riskFlags: [],
          checkedAt: now,
        },
      });
      tx.create(jobRef, {
        eventId, ownerUid, requestId, revision,
        status: "queued", attempts: 0, createdAt: now, updatedAt: now,
      });
    });

    return res.status(202).json({
      success: true, message: "Event submitted for verification.",
      eventId, requestId, status: "pending_review",
    });
  } catch (error) {
    console.error("submitHostedEvent:", error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.status ? error.message : "Unable to submit event right now.",
    });
  }
}

export async function getHostedEventStatus(req, res) {
  try {
    const ownerUid = req.user?.uid || req.user?.user_id || req.auth?.uid;
    if (!ownerUid) return res.status(401).json({ success: false, message: "Authentication required." });
    const snap = await events.doc(String(req.params.eventId || "")).get();
    if (!snap.exists) return res.status(404).json({ success: false, message: "Event not found." });
    const event = snap.data();
    if (event.createdBy !== ownerUid) return res.status(403).json({ success: false, message: "Access denied." });
    return res.json({
      success: true, eventId: snap.id, status: event.status,
      moderationStatus: event.moderationStatus,
      verification: event.verification || null,
    });
  } catch (error) {
    console.error("getHostedEventStatus:", error);
    return res.status(500).json({ success: false, message: "Unable to load event status." });
  }
}
