import "dotenv/config";

import http from "http";
import express from "express";
import cors from "cors";

import otpRoutes from "./src/routes/otpRoutes.js";
import profileVerificationRoutes from "./src/routes/profileVerificationRoutes.js";
import scrappaRoutes from "./src/routes/scrappaRoutes.js";
import brabbleRoutes from "./src/routes/brabbleRoutes.js";
import hostedEventRoutes from "./src/routes/hostedEventRoutes.js";
import teamMatchingRoutes from "./src/routes/teamMatchingRoutes.js";

import { startEventVerificationWorker } from "./src/services/eventVerificationWorker.js";
import { attachChatSocket } from "./src/services/chatSocket.js";

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

/* ==========================================
   CORS CONFIGURATION
========================================== */

const allowedOrigins = (
  process.env.CLIENT_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS."));
    },

    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "x-api-key",
    ],
  })
);

app.use(express.json({ limit: "2mb" }));

/* ==========================================
   GENERAL HEALTH ROUTES
========================================== */

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "LocalLens Backend is running.",
  });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "LocalLens API is healthy.",
  });
});

/* ==========================================
   EXISTING API ROUTES
========================================== */

// Brevo email OTP
app.use("/api/otp", otpRoutes);

// Profile verification
app.use("/api/verification", profileVerificationRoutes);

// Scrappa event discovery
app.use("/api/events/scrappa", scrappaRoutes);

// Brabble event discovery
app.use("/api/events/brabble", brabbleRoutes);

// Hosted events
app.use("/api/hosted-events", hostedEventRoutes);

/* ==========================================
   TEAMMATE / EVENT BUDDY MATCHING
========================================== */

app.use("/api/team-matching", teamMatchingRoutes);

/* ==========================================
   404 HANDLER
   MUST REMAIN AFTER ALL API ROUTES
========================================== */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found.",
    path: req.originalUrl,
  });
});

/* ==========================================
   GLOBAL ERROR HANDLER
========================================== */

app.use((error, req, res, next) => {
  console.error("Backend error:", error.message);

  if (res.headersSent) {
    return next(error);
  }

  res.status(error.status || 500).json({
    success: false,
    message: "Internal server error.",
  });
});

/* ==========================================
   START SERVER
========================================== */

// Real-time chat (Socket.IO) shares the same HTTP server
attachChatSocket(server);

server.listen(PORT, () => {
  console.log("----------------------------------");
  console.log("       LOCALLENS BACKEND");
  console.log("----------------------------------");
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);
  console.log(`OTP: http://localhost:${PORT}/api/otp`);
  console.log(`Verification: http://localhost:${PORT}/api/verification`);
  console.log(`Scrappa: http://localhost:${PORT}/api/events/scrappa`);
  console.log(`Brabble: http://localhost:${PORT}/api/events/brabble`);
  console.log(`Hosted events: http://localhost:${PORT}/api/hosted-events`);
  console.log(`Team matching: http://localhost:${PORT}/api/team-matching`);
  console.log("----------------------------------");

  startEventVerificationWorker();
});