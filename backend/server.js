
import "dotenv/config";

import express from "express";
import cors from "cors";
import { createServer } from "http";

import { attachChatSocket } from "./src/services/chatSocket.js";

import otpRoutes from "./src/routes/otpRoutes.js";
import profileVerificationRoutes from "./src/routes/profileVerificationRoutes.js";
import scrappaRoutes from "./src/routes/scrappaRoutes.js";
import brabbleRoutes from "./src/routes/brabbleRoutes.js";
import hostedEventRoutes from "./src/routes/hostedEventRoutes.js";
import teamMatchingRoutes from "./src/routes/teamMatchingRoutes.js";
import aiGuideRoutes from "./src/routes/aiGuideRoutes.js";

import { startEventVerificationWorker } from "./src/services/eventVerificationWorker.js";

const app = express();
const server = createServer(app);

const PORT = process.env.PORT || 5000;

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
    allowedHeaders: ["Content-Type", "Authorization", "x-api-key"],
    credentials: true,
  })
);

app.use(express.json({ limit: "2mb" }));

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

// Existing routes
app.use("/api/otp", otpRoutes);
app.use("/api/verification", profileVerificationRoutes);
app.use("/api/events/scrappa", scrappaRoutes);
app.use("/api/events/brabble", brabbleRoutes);
app.use("/api/hosted-events", hostedEventRoutes);
app.use("/api/team-matching", teamMatchingRoutes);

// AI Guide
app.use("/api/ai-guide", aiGuideRoutes);

// Initialize Socket.IO chat
const io = attachChatSocket(server, allowedOrigins);

console.log("Socket.IO chat initialized.");

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found.",
    path: req.originalUrl,
  });
});

// Global error handler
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

// Start HTTP + Socket.IO server
server.listen(PORT, () => {
  console.log("----------------------------------");
  console.log("       LOCALLENS BACKEND");
  console.log("----------------------------------");
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);
  console.log(`Scrappa: http://localhost:${PORT}/api/events/scrappa`);
  console.log(`Brabble: http://localhost:${PORT}/api/events/brabble`);
  console.log(`Team matching: http://localhost:${PORT}/api/team-matching`);
  console.log(`AI Guide: http://localhost:${PORT}/api/ai-guide`);
  console.log("Socket.IO: enabled");
  console.log("----------------------------------");

  startEventVerificationWorker();
});
