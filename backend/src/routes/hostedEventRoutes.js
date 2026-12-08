import express from "express";
import {
  getHostedEventStatus,
  submitHostedEvent,
} from "../controllers/hostedEventController.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = express.Router();

router.post("/:eventId/submit", requireAuth, submitHostedEvent);
router.get("/:eventId/status", requireAuth, getHostedEventStatus);

export default router;
