// Password rules shared by the server routes and the sign-up form.
// No server-only code in here, so the browser can import it too.

export const MIN_LENGTH = 8;
export const MAX_BYTES = 72; // bcrypt ignores everything after 72 bytes

type Info = { email?: string; name?: string };

// A short list of passwords attackers try first. Checked locally, no web service needed.
const COMMON = new Set([
  "password", "passw0rd", "p@ssw0rd", "p@ssword", "passwd", "pass", "passw",
  "mypassword", "changeme", "default", "guest", "test", "testing", "temp",
  "user", "root", "admin", "administrator", "login", "access", "secret",
  "qwerty", "qwertyuiop", "qwerty123", "asdfgh", "asdfghjkl", "zxcvbn",
  "zxcvbnm", "abc123", "abcd1234", "abcdef", "abcdefgh", "1q2w3e4r",
  "1qaz2wsx", "qazwsx", "letmein", "welcome", "welcome1", "iloveyou",
  "iloveu", "love", "lovely", "monkey", "dragon", "football", "baseball",
  "basketball", "soccer", "hockey", "cricket", "master", "sunshine",
  "princess", "trustno1", "shadow", "superman", "batman", "michael",
  "jordan", "harley", "hunter", "ranger", "buster", "thomas", "tigger",
  "robert", "killer", "george", "charlie", "andrew", "michelle", "jessica",
  "pepper", "daniel", "ashley", "bailey", "freedom", "whatever", "starwars",
  "computer", "internet", "summer", "winter", "flower", "cheese", "hello",
  "hellohello", "nothing", "myspace", "google", "facebook", "india",
  "india123", "kerala", "kochi", "bangalore", "bengaluru", "krishna",
  "ganesh", "sachin", "ronaldo", "messi", "liverpool", "arsenal", "chelsea",
]);

function typeCount(password: string) {
  return [
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
}

function isCommon(password: string) {
  const lower = password.toLowerCase();
  // "Password123!" is just "password" with decoration, so also check without the ends
  const core = lower.replace(/^[^a-z]+|[^a-z]+$/g, "");
  return COMMON.has(lower) || (core.length > 0 && COMMON.has(core));
}

function containsPersonalInfo(password: string, info?: Info) {
  if (!info) return false;
  const lower = password.toLowerCase();
  const parts: string[] = [];
  if (info.email) parts.push(info.email.split("@")[0]);
  if (info.name) parts.push(...info.name.split(/\s+/));
  return parts
    .map((p) => p.trim().toLowerCase())
    .filter((p) => p.length >= 4) // ignore very short parts like "Al"
    .some((p) => lower.includes(p));
}

// Returns an error message, or null when the password is acceptable
export function validatePassword(password: string, info?: Info): string | null {
  if (password.length < MIN_LENGTH) {
    return `Password must be at least ${MIN_LENGTH} characters`;
  }
  if (new TextEncoder().encode(password).length > MAX_BYTES) {
    return "Password is too long (maximum 72 bytes)";
  }
  if (typeCount(password) < 3) {
    return "Use at least 3 of these: lowercase letter, capital letter, number, symbol";
  }
  if (isCommon(password)) {
    return "That password is too common. Choose something harder to guess";
  }
  if (containsPersonalInfo(password, info)) {
    return "Password should not contain your name or email";
  }
  return null;
}

const LABELS = ["Too weak", "Weak", "Okay", "Good", "Strong"];

// Score from 0 to 4 for the strength bar in the form
export function passwordStrength(password: string, info?: Info) {
  if (!password) return { score: 0, label: LABELS[0] };

  const types = typeCount(password);
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (types >= 3) score++;
  if ((password.length >= 12 && types === 4) || password.length >= 16) score++;

  // A password that breaks a rule can never look better than "Weak"
  if (validatePassword(password, info) !== null) score = Math.min(score, 1);

  return { score, label: LABELS[score] };
}