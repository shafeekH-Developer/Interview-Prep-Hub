import { describe, it, expect } from "@jest/globals";
import bcrypt from "bcryptjs";
import { hashPassword, isLegacyHash, verifyPassword } from "./password";

describe("hashPassword", () => {
  it("creates an Argon2id hash that verifies", async () => {
    const hash = await hashPassword("Coffee#Tiger42");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(await verifyPassword("Coffee#Tiger42", hash)).toBe(true);
  });

  it("rejects a wrong password", async () => {
    const hash = await hashPassword("Coffee#Tiger42");
    expect(await verifyPassword("Coffee#Tiger43", hash)).toBe(false);
  });

  it("gives a different hash each time (random salt)", async () => {
    const a = await hashPassword("Coffee#Tiger42");
    const b = await hashPassword("Coffee#Tiger42");
    expect(a).not.toBe(b);
  });
});

describe("old bcrypt hashes", () => {
  const legacy = bcrypt.hashSync("Legacy#Pass1", 4);

  it("are recognised as legacy", async () => {
    expect(isLegacyHash(legacy)).toBe(true);
    expect(isLegacyHash(await hashPassword("Legacy#Pass1"))).toBe(false);
  });

  it("still verify, so existing users can log in", async () => {
    expect(await verifyPassword("Legacy#Pass1", legacy)).toBe(true);
    expect(await verifyPassword("wrong", legacy)).toBe(false);
  });
});

describe("verifyPassword", () => {
  it("returns false for a damaged hash instead of crashing", async () => {
    expect(await verifyPassword("anything", "not-a-hash")).toBe(false);
    expect(await verifyPassword("anything", "$argon2id$broken")).toBe(false);
  });
});