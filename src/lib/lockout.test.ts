import { describe, it, expect } from "@jest/globals";
import {
  LOCK_MINUTES,
  MAX_FAILED_LOGINS,
  isLocked,
  lockMessage,
  newLockUntil,
  shouldLock,
} from "./lockout";

const now = new Date("2026-12-03T10:00:00Z");

describe("isLocked", () => {
  it("is false when there is no lock", () => {
    expect(isLocked(undefined, now)).toBe(false);
    expect(isLocked(null, now)).toBe(false);
  });

  it("is true while the lock is in the future", () => {
    expect(isLocked(new Date("2026-12-03T10:05:00Z"), now)).toBe(true);
  });

  it("is false once the lock time has passed", () => {
    expect(isLocked(new Date("2026-12-03T09:59:00Z"), now)).toBe(false);
  });
});

describe("shouldLock", () => {
  it("locks only at the limit", () => {
    expect(shouldLock(MAX_FAILED_LOGINS - 1)).toBe(false);
    expect(shouldLock(MAX_FAILED_LOGINS)).toBe(true);
  });
});

describe("newLockUntil", () => {
  it("is LOCK_MINUTES after now", () => {
    expect(newLockUntil(now).getTime() - now.getTime()).toBe(
      LOCK_MINUTES * 60 * 1000
    );
  });
});

describe("lockMessage", () => {
  it("shows the minutes left, rounded up", () => {
    expect(lockMessage(new Date("2026-12-03T10:14:10Z"), now)).toMatch(
      /15 minutes/
    );
  });

  it("uses the singular for one minute", () => {
    expect(lockMessage(new Date("2026-12-03T10:00:30Z"), now)).toMatch(
      /1 minute[,.]/
    );
  });
});