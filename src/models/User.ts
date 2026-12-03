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
  },
  { timestamps: true }
);

export const User = models.User || model("User", userSchema);