
import crypto from "node:crypto";

const otpRecords = new Map();

const OTP_EXPIRY_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 45 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_SENDS_PER_HOUR = 5;

function hashOtp(email, otp) {
  const secret = process.env.OTP_HASH_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "OTP_HASH_SECRET must be at least 32 characters."
    );
  }

  return crypto
    .createHmac("sha256", secret)
    .update(`${email}:${otp}`)
    .digest();
}

export function generateOtp() {
  return crypto
    .randomInt(0, 1_000_000)
    .toString()
    .padStart(6, "0");
}

export function canSendOtp(email) {
  const record = otpRecords.get(email);

  if (!record) {
    return { allowed: true };
  }

  const now = Date.now();

  record.sendTimestamps = record.sendTimestamps.filter(
    (time) => now - time < 60 * 60 * 1000
  );

  const elapsed = now - record.lastSentAt;

  if (elapsed < RESEND_COOLDOWN_MS) {
    return {
      allowed: false,
      waitSeconds: Math.ceil(
        (RESEND_COOLDOWN_MS - elapsed) / 1000
      ),
    };
  }

  if (record.sendTimestamps.length >= MAX_SENDS_PER_HOUR) {
    return {
      allowed: false,
      hourlyLimit: true,
      waitSeconds: Math.max(
        1,
        Math.ceil(
          (60 * 60 * 1000 -
            (now - record.sendTimestamps[0])) / 1000
        )
      ),
    };
  }

  return { allowed: true };
}

export function saveOtp(email, otp) {
  const now = Date.now();
  const previous = otpRecords.get(email);

  const sendTimestamps = previous
    ? previous.sendTimestamps.filter(
        (time) => now - time < 60 * 60 * 1000
      )
    : [];

  sendTimestamps.push(now);

  otpRecords.set(email, {
    hash: hashOtp(email, otp),
    expiresAt: now + OTP_EXPIRY_MS,
    lastSentAt: now,
    sendTimestamps,
    attempts: 0,
  });
}

export function verifyOtp(email, otp) {
  const record = otpRecords.get(email);

  if (!record) {
    return { valid: false, reason: "missing" };
  }

  const now = Date.now();

  if (now > record.expiresAt) {
    otpRecords.delete(email);
    return { valid: false, reason: "expired" };
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    otpRecords.delete(email);
    return { valid: false, reason: "locked" };
  }

  record.attempts += 1;

  const submittedHash = hashOtp(email, otp);

  const valid = crypto.timingSafeEqual(
    record.hash,
    submittedHash
  );

  if (valid) {
    otpRecords.delete(email);
    return { valid: true };
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    otpRecords.delete(email);
    return { valid: false, reason: "locked" };
  }

  return { valid: false, reason: "incorrect" };
}
