import { Schema, model, models } from "mongoose";

export const OTP_PURPOSES = ["verify", "reset"] as const;

const otpSchema = new Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    purpose: { type: String, enum: OTP_PURPOSES, required: true },
    // Only a hash of the 6-digit code is stored, never the code itself
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    lastSentAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// One active code per email and purpose; a new request replaces the old one
otpSchema.index({ email: 1, purpose: 1 }, { unique: true });

// MongoDB deletes the document automatically once expiresAt has passed
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Otp = models.Otp || model("Otp", otpSchema);