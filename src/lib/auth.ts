import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { cookies } from "next/headers";
import { User } from "../models/User";
import { connectDB } from "./mongodb";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("Please add JWT_SECRET to your .env.local file");
}

const COOKIE_NAME = "token";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

// tokenVersion goes up whenever the password changes, which ends older sessions
export function signToken(userId: string, tokenVersion = 0) {
  return jwt.sign({ userId, v: tokenVersion }, JWT_SECRET as string, {
    algorithm: "HS256",
    expiresIn: MAX_AGE_SECONDS,
  });
}

export async function setAuthCookie(token: string) {
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearAuthCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

// Returns the logged-in user's id, or null if not logged in
export async function getUserId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const payload = jwt.verify(token, JWT_SECRET as string, {
      algorithms: ["HS256"],
    }) as { userId?: string; v?: number };

    if (!payload.userId || !mongoose.isValidObjectId(payload.userId)) {
      return null;
    }

    // The token must still match the account's current session version
    await connectDB();
    const user = await User.findById(payload.userId).select("tokenVersion");
    if (!user) return null;
    if ((user.tokenVersion ?? 0) !== (payload.v ?? 0)) return null;

    return payload.userId;
  } catch {
    return null;
  }
}