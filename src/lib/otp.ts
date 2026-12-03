import crypto from "crypto";
import { Otp } from "../models/Otp";
import { sendOtpEmail, OtpPurpose } from "./mail";

const CODE_TTL_MS = 10 * 60 * 1000; // code is valid for 10 minutes
const RESEND_WAIT_MS = 60 * 1000; // wait 60 seconds between codes
const MAX_ATTEMPTS = 5; // wrong guesses allowed per code

export type OtpResult =
  | { ok: true }
  | { ok: false; error: string; status: number };

const GENERIC_ERROR = "Code is wrong or has expired";

function hashCode(email: string, purpose: OtpPurpose, code: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return crypto
    .createHmac("sha256", secret)
    .update(`${email}:${purpose}:${code}`)
    .digest("hex");
}

// Create a new 6-digit code, save its hash and email it
export async function issueOtp(
  email: string,
  purpose: OtpPurpose
): Promise<OtpResult> {
  const existing = await Otp.findOne({ email, purpose });
  if (existing) {
    const waitMs =
      new Date(existing.lastSentAt).getTime() + RESEND_WAIT_MS - Date.now();
    if (waitMs > 0) {
      return {
        ok: false,
        status: 429,
        error: `Please wait ${Math.ceil(waitMs / 1000)} seconds before asking for a new code`,
      };
    }
  }

  const code = String(crypto.randomInt(100000, 1000000));
  await Otp.findOneAndUpdate(
    { email, purpose },
    {
      codeHash: hashCode(email, purpose, code),
      expiresAt: new Date(Date.now() + CODE_TTL_MS),
      attempts: 0,
      lastSentAt: new Date(),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  try {
    await sendOtpEmail(email, code, purpose);
  } catch (error) {
    await Otp.deleteOne({ email, purpose });
    throw error;
  }
  return { ok: true };
}

// Check a code the user typed. A correct code is used up immediately.
export async function checkOtp(
  email: string,
  purpose: OtpPurpose,
  code: string
): Promise<OtpResult> {
  if (!/^\d{6}$/.test(code)) {
    return { ok: false, status: 400, error: GENERIC_ERROR };
  }

  // Count the attempt first, so parallel guesses cannot beat the limit
  const otp = await Otp.findOneAndUpdate(
    { email, purpose },
    { $inc: { attempts: 1 } },
    { new: true }
  );

  if (!otp || new Date(otp.expiresAt).getTime() < Date.now()) {
    return { ok: false, status: 400, error: GENERIC_ERROR };
  }

  if (otp.attempts > MAX_ATTEMPTS) {
    await Otp.deleteOne({ _id: otp._id });
    return {
      ok: false,
      status: 429,
      error: "Too many wrong attempts. Please request a new code",
    };
  }

  const expected = Buffer.from(otp.codeHash, "hex");
  const given = Buffer.from(hashCode(email, purpose, code), "hex");
  const matches =
    expected.length === given.length && crypto.timingSafeEqual(expected, given);

  if (!matches) {
    return { ok: false, status: 400, error: GENERIC_ERROR };
  }

  await Otp.deleteOne({ _id: otp._id });
  return { ok: true };
}