export const MAX_FAILED_LOGINS = 5;
export const LOCK_MINUTES = 15;

// True while the account is still locked
export function isLocked(
  lockUntil: Date | null | undefined,
  now: Date = new Date()
): boolean {
  return !!lockUntil && lockUntil.getTime() > now.getTime();
}

// True once the failed-attempt counter reaches the limit
export function shouldLock(failedLogins: number): boolean {
  return failedLogins >= MAX_FAILED_LOGINS;
}

export function newLockUntil(now: Date = new Date()): Date {
  return new Date(now.getTime() + LOCK_MINUTES * 60 * 1000);
}

export function lockMessage(lockUntil: Date, now: Date = new Date()): string {
  const minutes = Math.max(
    1,
    Math.ceil((lockUntil.getTime() - now.getTime()) / 60000)
  );
  return `Too many failed attempts. Try again in ${minutes} minute${
    minutes === 1 ? "" : "s"
  }, or reset your password.`;
}