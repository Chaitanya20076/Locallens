
import { db, default as admin } from "../config/firebase.js";
import { verifyHostedEvent } from "./eventVerificationService.js";

const jobs = db.collection("eventVerificationJobs");
const events = db.collection("events");

let workerTimer = null;
let workerBusy = false;

async function claimJob(jobRef) {
  return db.runTransaction(async tx => {
    const snap = await tx.get(jobRef);

    if (!snap.exists || snap.data().status !== "queued") {
      return null;
    }

    const data = snap.data();

    tx.update(jobRef, {
      status: "processing",
      attempts: Number(data.attempts || 0) + 1,
      startedAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return data;
  });
}

async function processJob(jobSnapshot) {
  const jobRef = jobSnapshot.ref;
  const job = await claimJob(jobRef);

  if (!job) return;

  const eventRef = events.doc(job.eventId);

  try {
    const snap = await eventRef.get();

    if (!snap.exists) {
      throw new Error("Submitted event no longer exists.");
    }

    const event = snap.data();

    if (
      event.createdBy !== job.ownerUid ||
      event.status !== "pending_review" ||
      event.moderationStatus !== "verifying" ||
      event.verificationRequestId !== job.requestId
    ) {
      await jobRef.update({
        status: "cancelled",
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        error: "A newer submission superseded this job.",
      });

      return;
    }

    const result = await verifyHostedEvent(event);

    const now =
      admin.firestore.FieldValue.serverTimestamp();

    const status =
      result.decision === "approve"
        ? "published"
        : result.decision === "reject"
          ? "rejected"
          : "pending_review";

    const moderationStatus =
      result.decision === "approve"
        ? "approved"
        : result.decision === "reject"
          ? "rejected"
          : "pending";

    await db.runTransaction(async tx => {
      const latest = await tx.get(eventRef);

      if (!latest.exists) {
        throw new Error(
          "Event disappeared during verification."
        );
      }

      const current = latest.data();

      if (
        current.createdBy !== job.ownerUid ||
        current.status !== "pending_review" ||
        current.moderationStatus !== "verifying" ||
        current.verificationRequestId !== job.requestId
      ) {
        tx.update(jobRef, {
          status: "cancelled",
          updatedAt: now,
          error: "A newer submission superseded this result.",
        });

        return;
      }

      tx.update(eventRef, {
        status,
        moderationStatus,
        updatedAt: now,

        verification: {
          provider: result.provider || "unknown",
          model: result.model || null,
          jobStatus: "completed",
          decision: result.decision,
          confidence: result.confidence ?? 0,
          reasons: result.reasons || [],
          riskFlags: result.riskFlags || [],
          checks: result.checks || {},
          urlChecks: result.urlChecks || {},
          evidence: result.evidence || {},
          checkedAt: now,
        },
      });

      tx.update(jobRef, {
        status: "completed",
        decision: result.decision,
        completedAt: now,
        updatedAt: now,
      });
    });

    console.log(
      `Event verification finished: ${job.eventId} -> ${result.decision}`
    );

  } catch (error) {
    console.error(
      `Event verification failed for ${job.eventId}:`,
      error
    );

    const now =
      admin.firestore.FieldValue.serverTimestamp();

    await db.runTransaction(async tx => {
      const latest = await tx.get(eventRef);

      if (latest.exists) {
        const current = latest.data();

        // An old job must never overwrite a newer submission.
        if (
          current.verificationRequestId === job.requestId &&
          current.createdBy === job.ownerUid
        ) {
          tx.update(eventRef, {
            status: "pending_review",
            moderationStatus: "pending",
            updatedAt: now,

            verification: {
              provider: "verification_worker",
              jobStatus: "failed",
              decision: "review",
              confidence: 0,

              reasons: [
                "Automated verification could not complete. Your event remains in review and has not been rejected.",
              ],

              riskFlags: [],
              errorCode: "VERIFICATION_UNAVAILABLE",
              checkedAt: now,
            },
          });
        }
      }

      tx.set(
        jobRef,
        {
          status: "failed",
          error: String(
            error.message || "Verification failed"
          ).slice(0, 300),
          updatedAt: now,
        },
        { merge: true }
      );
    });
  }
}

async function pollQueue() {
  if (workerBusy) return;

  workerBusy = true;

  try {
    const snapshot = await jobs
      .where("status", "==", "queued")
      .limit(3)
      .get();

    for (const job of snapshot.docs) {
      await processJob(job);
    }

  } catch (error) {
    console.error(
      "Event verification queue polling failed:",
      error
    );

  } finally {
    workerBusy = false;
  }
}

export function startEventVerificationWorker() {
  if (workerTimer) return;

  console.log(
    "LocalLens background event verification worker started."
  );

  pollQueue();

  workerTimer = setInterval(pollQueue, 5000);
}

export function stopEventVerificationWorker() {
  if (workerTimer) {
    clearInterval(workerTimer);
  }

  workerTimer = null;
}
