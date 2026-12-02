import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("Please add JWT_SECRET to your .env.local file");
}

const COOKIE_NAME = "token";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export function signToken(userId: string) {
  return jwt.sign({ userId }, JWT_SECRET as string, {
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
    }) as { userId?: string };
    return payload.userId ?? null;
  } catch {
    return null;
  }
}