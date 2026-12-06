export interface AllowedStudent {
  rollNumber: string;
  normalizedRoll: string;
  studentName: string;
  passwordHash: string;
  isTestAccount?: boolean;
}

/**
 * Public Open-Access Cohort Registry
 * All personal student names, roll numbers, and password hashes have been removed for public release.
 * Every visitor enters any display name (no password required) and is deterministically assigned
 * one of the 15 handcrafted multi-lab puzzle sets (SET01..SET15).
 */
export const ALLOWED_STUDENTS: AllowedStudent[] = [];

export const PUBLIC_PUZZLE_KEYS = [
  "SET01",
  "SET02",
  "SET03",
  "SET04",
  "SET05",
  "SET06",
  "SET07",
  "SET08",
  "SET09",
  "SET10",
  "SET11",
  "SET12",
  "SET13",
  "SET14",
  "SET15",
] as const;

/**
 * Deterministically maps a user's name (or seed) to one of the 15 handcrafted lab puzzle sets (SET01..SET15).
 * Ensures the same user always receives the exact same puzzle set across logins.
 */
export function getAssignedPuzzleKey(nameOrSeed: string): string {
  const clean = (nameOrSeed || "CANDIDATE").trim().toUpperCase().replace(/\s+/g, " ");
  if ((PUBLIC_PUZZLE_KEYS as readonly string[]).includes(clean.replace(/[-\s]/g, ""))) {
    return clean.replace(/[-\s]/g, "");
  }
  let hash = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    hash ^= clean.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const idx = (hash >>> 0) % PUBLIC_PUZZLE_KEYS.length;
  return PUBLIC_PUZZLE_KEYS[idx];
}

/**
 * Derives a stable, collision-resistant candidate ID from display name + hardware fingerprint.
 * Preserves 1-device / 1-IP anti-collusion locks while preventing different visitors with the
 * same common first name from overwriting each other across distinct devices/networks.
 */
export function derivePublicCandidateId(studentName: string, deviceId: string): string {
  const cleanName = (studentName || "GUEST").trim().toUpperCase().replace(/\s+/g, " ");
  const cleanDev = (deviceId || "UNKNOWN").trim();
  const input = `${cleanName}::${cleanDev}`;
  let h1 = 0x811c9dc5;
  let h2 = 0xdeadbeef;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch;
    h2 = Math.imul(h2, 2654435761);
  }
  const hex1 = (h1 >>> 0).toString(16).toUpperCase().padStart(8, "0");
  const hex2 = (h2 >>> 0).toString(16).toUpperCase().padStart(4, "0").slice(0, 4);
  return `USR-${hex1}${hex2}`;
}

export function isRollAllowed(identifier: string): { allowed: boolean; student?: AllowedStudent } {
  const clean = (identifier || "").trim().toUpperCase();
  if (!clean) return { allowed: false };
  return {
    allowed: true,
    student: {
      rollNumber: clean,
      normalizedRoll: clean.replace(/[\/\s-]/g, ""),
      studentName: clean,
      passwordHash: "",
      isTestAccount: false,
    },
  };
}

export function isTestRoll(_roll: string): boolean {
  return false;
}

export function verifyStudentPassword(
  roll: string,
  _passwordInput: string
): { valid: boolean; student?: AllowedStudent; error?: string } {
  return {
    valid: true,
    student: isRollAllowed(roll).student,
  };
}

export function isStudentNameMatch(_inputName: string, _officialName: string): boolean {
  return true;
}
