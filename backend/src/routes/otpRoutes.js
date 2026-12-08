
import { Router } from "express";

import {
  canSendOtp,
  generateOtp,
  saveOtp,
  verifyOtp,
} from "../services/otpStore.js";

import { sendSignupOtpEmail } from "../services/brevoEmailService.js";
import { auth } from "../config/firebase.js";

const router = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeEmail = (value) =>
  typeof value === "string"
    ? value.trim().toLowerCase()
    : "";

async function emailAlreadyRegistered(email) {
  try {
    await auth.getUserByEmail(email);
    return true;
  } catch (error) {
    if (error.code === "auth/user-not-found") {
      return false;
    }

    throw error;
  }
}

// POST /api/otp/send
router.post("/send", async (req, res) => {
  res.set("Cache-Control", "no-store");

  const email = normalizeEmail(req.body?.email);

  if (!EMAIL_REGEX.test(email) || email.length > 254) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid email address.",
    });
  }

  try {
    if (await emailAlreadyRegistered(email)) {
      return res.status(409).json({
        success: false,
        message: "This email already has an account. Please sign in.",
      });
    }

    const limit = canSendOtp(email);

    if (!limit.allowed) {
      return res.status(429).json({
        success: false,
        message: limit.hourlyLimit
          ? "Too many OTP requests. Please try again later."
          : "Please wait before requesting another code.",
        resendAfterSeconds: limit.waitSeconds,
      });
    }

    const otp = generateOtp();

    await sendSignupOtpEmail(email, otp);

    // Save the OTP only after Brevo accepts the email request.
    saveOtp(email, otp);

    return res.status(200).json({
      success: true,
      message: "Verification code sent successfully.",
      resendAfterSeconds: 45,
    });
  } catch (error) {
    console.error("Send OTP error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Unable to send the verification email. Please try again.",
    });
  }
});

// POST /api/otp/verify
router.post("/verify", async (req, res) => {
  res.set("Cache-Control", "no-store");

  const email = normalizeEmail(req.body?.email);
  const otp = typeof req.body?.otp === "string"
    ? req.body.otp.trim()
    : "";

  const password = req.body?.password;
  const name = typeof req.body?.name === "string"
    ? req.body.name.trim()
    : "";

  if (
    !EMAIL_REGEX.test(email) ||
    !/^\d{6}$/.test(otp) ||
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128
  ) {
    return res.status(400).json({
      success: false,
      message: "Enter valid signup details and a 6-digit OTP.",
    });
  }

  if (name.length > 100) {
    return res.status(400).json({
      success: false,
      message: "Name must be 100 characters or fewer.",
    });
  }

  try {
    if (await emailAlreadyRegistered(email)) {
      return res.status(409).json({
        success: false,
        message: "This email already has an account. Please sign in.",
      });
    }

    const result = verifyOtp(email, otp);

    if (!result.valid) {
      const messages = {
        missing: "No active code found. Request a new one.",
        expired: "Your code has expired. Request a new one.",
        locked: "Too many incorrect attempts. Request a new code.",
        incorrect: "Incorrect verification code. Please try again.",
      };

      return res.status(400).json({
        success: false,
        message: messages[result.reason],
        reason: result.reason,
      });
    }

    // Email is marked verified because the OTP was successfully checked.
    const user = await auth.createUser({
      email,
      password,
      displayName: name || undefined,
      emailVerified: true,
      disabled: false,
    });

    return res.status(201).json({
      success: true,
      message: "Email verified and account created successfully.",
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        emailVerified: user.emailVerified,
      },
    });
  } catch (error) {
    console.error("OTP verification error:", error);

    if (error.code === "auth/email-already-exists") {
      return res.status(409).json({
        success: false,
        message: "This email already has an account. Please sign in.",
      });
    }

    if (error.code === "auth/invalid-password") {
      return res.status(400).json({
        success: false,
        message: "Please choose a stronger password.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to complete signup. Please try again.",
    });
  }
});

export default router;
