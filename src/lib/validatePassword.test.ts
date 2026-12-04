import { describe, it, expect } from "@jest/globals";
import { passwordStrength, validatePassword } from "./validatePassword";

describe("validatePassword", () => {
  it("accepts a strong password", () => {
    expect(validatePassword("Coffee#Tiger42")).toBeNull();
  });

  it("accepts 3 character types without a symbol", () => {
    expect(validatePassword("Tigers2play")).toBeNull();
  });

  it("rejects passwords shorter than 8 characters", () => {
    expect(validatePassword("Ab1!")).toMatch(/at least 8/);
  });

  it("rejects passwords longer than 72 bytes", () => {
    expect(validatePassword("Aa1" + "x".repeat(80))).toMatch(/too long/);
  });

  it("rejects passwords with fewer than 3 character types", () => {
    expect(validatePassword("alllowercaseletters")).toMatch(/at least 3/);
  });

  it("rejects common passwords, even when decorated", () => {
    expect(validatePassword("Password1")).toMatch(/too common/);
    expect(validatePassword("Qwerty123")).toMatch(/too common/);
    expect(validatePassword("Password@123")).toMatch(/too common/);
  });

  it("rejects passwords containing the email name", () => {
    expect(
      validatePassword("Shafeek#2026x", { email: "shafeek@gmail.com" })
    ).toMatch(/name or email/);
  });

  it("rejects passwords containing a part of the name", () => {
    expect(
      validatePassword("Hussain!2026a", { name: "Shafeek Hussain" })
    ).toMatch(/name or email/);
  });

  it("ignores very short name parts", () => {
    expect(validatePassword("Alpha#Bravo9", { name: "Al Bo" })).toBeNull();
  });
});

describe("passwordStrength", () => {
  it("scores an empty password as 0", () => {
    expect(passwordStrength("").score).toBe(0);
  });

  it("keeps a rule-breaking password at Weak or lower", () => {
    expect(passwordStrength("Password1").score).toBeLessThanOrEqual(1);
  });

  it("scores a long mixed password as Strong", () => {
    const result = passwordStrength("Coffee#Tiger42x");
    expect(result.score).toBe(4);
    expect(result.label).toBe("Strong");
  });
});