import { Schema, model, models } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    // Accounts created before email verification existed stay verified (default true).
    // The register route must set emailVerified: false explicitly for new accounts.
    emailVerified: { type: Boolean, default: true },
    // Login lockout: wrong passwords in a row, and when the lock ends
    failedLogins: { type: Number, default: 0 },
    lockUntil: { type: Date },
    // Goes up when the password changes, which logs out all older sessions
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const User = models.User || model("User", userSchema);