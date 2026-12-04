import bcrypt from "bcryptjs";
import { hash, verify } from "@node-rs/argon2";

// Argon2id settings recommended by OWASP: 19 MiB of memory, 2 passes, 1 thread
const OPTIONS = { memoryCost: 19456, timeCost: 2, parallelism: 1 };

export function hashPassword(password: string): Promise<string> {
  return hash(password, OPTIONS);
}

// Old accounts have bcrypt hashes, which start with "$2"
export function isLegacyHash(stored: string): boolean {
  return stored.startsWith("$2");
}

// Works for both bcrypt (old) and Argon2id (new) hashes
export async function verifyPassword(
  password: string,
  stored: string
): Promise<boolean> {
  try {
    if (isLegacyHash(stored)) return await bcrypt.compare(password, stored);
    return await verify(stored, password);
  } catch {
    return false; // a damaged hash never counts as a match
  }
}

// For unknown emails: do the same kind of work as a real check, so the
// response time doesn't reveal whether the email has an account.
let dummyHash: Promise<string> | undefined;
export async function burnPasswordCheck(password: string): Promise<void> {
  if (!dummyHash) dummyHash = hashPassword("not-a-real-password");
  await verifyPassword(password, await dummyHash);
}