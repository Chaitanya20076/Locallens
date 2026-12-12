// 1-to-1 chat for connected teammates.
// - Real-time delivery over Socket.IO.
// - Every message is saved in Firestore so offline users receive it later:
//     connectionMatches/{matchId}/messages/{messageId}
// - Unread counts live on the match doc: connectionMatches/{matchId}.unread.{uid}
// - Chat is closed after the event date. Each message carries an `expireAt`
//   field so a Firestore TTL policy can delete it automatically.
import { Server } from "socket.io";
import admin, { auth, db } from "../config/firebase.js";

const MATCHES = "connectionMatches";
const SEARCHES = "connectionSearches";
const MAX_LEN = 1000;
const HISTORY_LIMIT = 200;

// Event date -> end of that day (server local time). Same rule as the frontend.
function deadlineFrom(value) {
  if (!value) return null;
  let date;
  if (typeof value?.toDate === "function") date = value.toDate();
  else if (typeof value?._seconds === "number") date = new Date(value._seconds * 1000);
  else if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    const [y, m, d] = String(value).split("-").map(Number);
    date = new Date(y, m - 1, d);
  } else date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(23, 59, 59, 999);
  return date.getTime();
}

// Short-lived cache of match access info (not chat content).
const accessCache = new Map(); // matchId -> { deadline, userIds }

async function loadAccess(matchId) {
  const cached = accessCache.get(matchId);
  if (cached) return cached;

  const matchDoc = await db.collection(MATCHES).doc(matchId).get();
  if (!matchDoc.exists) return null;
  const match = matchDoc.data();
  if (match.status !== "connected") return null;

  let deadline = null;
  for (const searchId of match.searchIds || []) {
    const s = await db.collection(SEARCHES).doc(searchId).get();
    const d = deadlineFrom(s.data()?.eventSnapshot?.date);
    if (d) { deadline = d; break; }
  }
  if (!deadline) return null;

  const access = { deadline, userIds: match.userIds || [] };
  accessCache.set(matchId, access);
  return access;
}

// Returns access only if this user belongs to the match and the chat is open.
async function openAccess(matchId, uid) {
  const access = await loadAccess(String(matchId || ""));
  if (!access || !access.userIds.includes(uid)) return null;
  if (Date.now() >= access.deadline) {
    accessCache.delete(matchId);
    return null;
  }
  return access;
}

async function markRead(matchId, uid) {
  await db.collection(MATCHES).doc(matchId).set(
    { unread: { [uid]: 0 } },
    { merge: true }
  );
}

export function attachChatSocket(
  httpServer,
  allowedOrigins = ["http://localhost:5173"]
) {
  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
      credentials: true,
    },
    transports: ["websocket", "polling"],
  });

  io.use(async (socket, next) => {
    try {
      const decoded = await auth.verifyIdToken(socket.handshake.auth?.token || "");
      socket.data.uid = decoded.uid;
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const uid = socket.data.uid;

    socket.on("chat:join", async ({ matchId } = {}, ack = () => {}) => {
      try {
        const access = await openAccess(matchId, uid);
        if (!access) return ack({ ok: false, message: "Chat unavailable or closed." });
        socket.join(`match:${matchId}`);
        ack({ ok: true, deadline: access.deadline });
      } catch {
        ack({ ok: false, message: "Could not join chat." });
      }
    });

    // Past messages (including ones sent while this user was offline).
    socket.on("chat:history", async ({ matchId } = {}, ack = () => {}) => {
      try {
        const access = await openAccess(matchId, uid);
        if (!access) return ack({ ok: false, message: "Chat unavailable or closed." });

        const snap = await db
          .collection(MATCHES).doc(matchId)
          .collection("messages")
          .orderBy("ts", "desc")
          .limit(HISTORY_LIMIT)
          .get();

        const messages = snap.docs
          .map((d) => ({ id: d.id, matchId, from: d.data().from, text: d.data().text, ts: d.data().ts }))
          .reverse();

        ack({ ok: true, messages });
      } catch (err) {
        console.error("[chat] history failed:", err.message);
        ack({ ok: false, message: "Could not load messages." });
      }
    });

    socket.on("chat:read", async ({ matchId } = {}) => {
      try {
        const access = await openAccess(matchId, uid);
        if (access) await markRead(matchId, uid);
      } catch (err) {
        console.error("[chat] read failed:", err.message);
      }
    });

    socket.on("chat:message", async ({ matchId, text } = {}, ack = () => {}) => {
      try {
        const body = typeof text === "string" ? text.trim().slice(0, MAX_LEN) : "";
        if (!body) return ack({ ok: false, message: "Message is empty." });

        const access = await openAccess(matchId, uid);
        const room = `match:${matchId}`;

        if (!access) {
          io.to(room).emit("chat:closed", { matchId });
          io.in(room).socketsLeave(room);
          return ack({ ok: false, message: "This chat has closed." });
        }

        const otherUid = access.userIds.find((id) => id !== uid);
        const ts = Date.now();
        const matchRef = db.collection(MATCHES).doc(matchId);
        const messageRef = matchRef.collection("messages").doc();

        const batch = db.batch();
        batch.set(messageRef, {
          from: uid,
          text: body,
          ts,
          // Used by a Firestore TTL policy to auto-delete after the event.
          expireAt: admin.firestore.Timestamp.fromMillis(access.deadline),
        });
        batch.set(
          matchRef,
          {
            lastMessageAt: ts,
            ...(otherUid
              ? { unread: { [otherUid]: admin.firestore.FieldValue.increment(1) } }
              : {}),
          },
          { merge: true }
        );
        await batch.commit();

        const message = { id: messageRef.id, matchId, from: uid, text: body, ts };

        // Live delivery to the other person if they're online.
        // If they're offline, the saved message + unread counter reach them later.
        socket.to(room).emit("chat:message", message);
        ack({ ok: true, message });
      } catch (err) {
        console.error("[chat] send failed:", err.message);
        ack({ ok: false, message: "Message could not be sent." });
      }
    });
  });

  setInterval(() => {
    const now = Date.now();
    for (const [id, a] of accessCache) if (now >= a.deadline) accessCache.delete(id);
  }, 10 * 60 * 1000).unref();

  return io;
}