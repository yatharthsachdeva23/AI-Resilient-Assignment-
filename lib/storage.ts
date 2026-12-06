import { Redis } from "@upstash/redis";
import { isTestRoll, ALLOWED_STUDENTS } from "@/lib/studentRoster";

export interface AttemptRecord {
  component: "gan" | "vae" | "lstm";
  score: number;
  timestamp: string;
  systemAttemptNumber?: number;
  details?: any;
}

export interface FacePhotoRecord {
  id: string;
  photoBase64: string;
  timestamp: string;
  systemAttemptNumber: number;
  eventType: "INITIAL_REGISTRATION" | "SESSION_RECONNECT" | "RETRY_ATTEMPT";
}

export interface Lab1ImageRecord {
  id: string;
  imageBase64: string;
  timestamp: string;
  attemptNumber: number; // Lab attempt
  systemAttemptNumber: number; // Big attempt (incremented on reset)
  score: number;
  promptText?: string;
  effectiveScore?: number;
}

export interface AiDetectionRecord {
  id: string;
  rollNumber: string;
  studentName: string;
  labName: string;
  detectionReason: string;
  timestamp: string;
  systemAttemptNumber: number;
  labAttemptNumber?: number;
  ipAddress: string;
  deviceId: string;
  userAgent?: string;
  status: "ACTIVE" | "ARCHIVED_ON_RESET";
  auditDetails?: any;
}

export interface ErrorDefinition {
  code: string;
  id: string;
  name: string;
  category: "NETWORK" | "DEVICE" | "BIOMETRIC" | "IDENTITY" | "AUTOMATION" | "SYSTEM";
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  description: string;
}

export const ERROR_INDEX: Record<string, ErrorDefinition> = {
  "ERR-01": {
    code: "ERR-01",
    id: "SAME_WIFI_ANOTHER_LAPTOP_BLOCKED",
    name: "Multi-Candidate Same-IP Collision",
    category: "NETWORK",
    severity: "CRITICAL",
    description: "Another candidate attempted examination entry from an IP address / local network already bound to another registered student's session.",
  },
  "ERR-02": {
    code: "ERR-02",
    id: "SAME_DEVICE_ANOTHER_STUDENT_BLOCKED",
    name: "Hardware Device Reuse Collision",
    category: "DEVICE",
    severity: "CRITICAL",
    description: "A candidate attempted examination entry on a physical device (hardware fingerprint) already registered to another student.",
  },
  "ERR-03": {
    code: "ERR-03",
    id: "FOREIGN_IP_BLOCKED",
    name: "Geo-Fencing Violation / VPN Tunnel Detected",
    category: "NETWORK",
    severity: "HIGH",
    description: "Request originated from outside India or passed through an unauthorized commercial VPN / proxy tunnel.",
  },
  "ERR-04": {
    code: "ERR-04",
    id: "BIOMETRIC_VERIFICATION_FAILED",
    name: "Facial Recognition / Dynamic Liveness Failure",
    category: "BIOMETRIC",
    severity: "HIGH",
    description: "Webcam facial verification failed (no live human face detected, dynamic motion liveness check failed, or static screenshot replay detected).",
  },
  "ERR-05": {
    code: "ERR-05",
    id: "STUDENT_NAME_MISMATCH",
    name: "Candidate Name Mismatch",
    category: "IDENTITY",
    severity: "HIGH",
    description: "Entered student name does not match the registered candidate name on the official DTU IT429 examination cohort roster.",
  },
  "ERR-06": {
    code: "ERR-06",
    id: "UNAUTHORIZED_ROLL_NUMBER",
    name: "Unregistered Roll Number",
    category: "IDENTITY",
    severity: "HIGH",
    description: "Roll number entered is not enrolled in the official DTU IT429 examination cohort roster.",
  },
  "ERR-07": {
    code: "ERR-07",
    id: "AUTOMATED_AGENT_REFUSAL",
    name: "Headless / Automated Script Blocked",
    category: "AUTOMATION",
    severity: "CRITICAL",
    description: "Automated browser runner, scraper, or headless AI agent signature detected and blocked by security gateway.",
  },
  "ERR-08": {
    code: "ERR-08",
    id: "RATE_LIMIT_EXCEEDED",
    name: "Rapid API Burst / Rate Limit Exceeded",
    category: "NETWORK",
    severity: "MEDIUM",
    description: "Session initialization or verification requests fired faster than the allowable security threshold.",
  },
  "ERR-09": {
    code: "ERR-09",
    id: "CRYPTO_CHALLENGE_FAILED",
    name: "Client Cryptographic Proof Mismatch",
    category: "SYSTEM",
    severity: "HIGH",
    description: "Browser WebCrypto hardware signature or client runtime proof failed cryptographic verification.",
  },
  "ERR-10": {
    code: "ERR-10",
    id: "SYNTHETIC_PHOTO_REJECTED",
    name: "Synthetic / Virtual Camera Photo Rejected",
    category: "BIOMETRIC",
    severity: "HIGH",
    description: "Optical sensor noise, JPEG metadata, or compression artifacts indicated a synthetic, cropped, or virtual camera image.",
  },
};

export interface ErrorLogEntry {
  id: string;
  timestamp: string;
  errorCode: string;
  errorName: string;
  category: string;
  severity: string;
  errorMessage: string;
  rollNumber?: string;
  studentName?: string;
  deviceId?: string;
  clientIp: string;
  natIp?: string;
  userAgent?: string;
  photoBase64?: string;
  additionalDetails?: string;
  systemAttemptNumber?: number;
}

export interface AccessLogEntry {
  id: string;
  timestamp: string;
  eventType: "ENTRY" | "EXIT" | "RECONNECT";
  rollNumber: string;
  studentName: string;
  deviceId: string;
  ipAddress: string;
  userAgent: string;
  details?: string;
}

export interface StudentRecord {
  rollNumber: string;
  studentName: string;
  assignedPuzzleKey?: string;
  deviceId: string;
  ipAddress: string;
  userAgent: string;
  startedAt: string;
  completedAt?: string;
  timeTakenSeconds?: number;
  photoBase64?: string; // Captured webcam verification snapshot
  lab1ImageBase64?: string; // Submitted Lab 1 GAN artwork image
  generatedArtworkBase64?: string;
  generatedArtworkPrompt?: string;
  lastActive?: string;
  strikes: number;
  isFlagged: boolean;
  flagReason?: string;
  flaggedLabs?: string[]; // e.g. ["Lab 1: GAN Image Synthesis", "Lab 2: VAE Latent Exploration"]
  aiPenaltyCycles?: number; // Total number of invalidated AI attempt cycles (5 marks deduction per cycle)
  cumulativePenaltyMarks?: number;
  systemAttemptNumber?: number; // Big attempt incremented only on Reset Examination Session (starts at 1)
  allFacePhotos?: FacePhotoRecord[]; // All face verification photos across all attempts
  allLab1Images?: Lab1ImageRecord[]; // All submitted Lab 1 GAN artwork images across all attempts

  // 3 Core Component Best Scores & Attempt Counts
  ganScore: number;
  ganAttempts: number;
  ganAttempted: boolean;
  simulatedGanScore?: number;

  vaeScore: number;
  vaeAttempts: number;
  vaeAttempted: boolean;
  simulatedVaeScore?: number;

  lstmScore: number;
  lstmAttempts: number;
  lstmAttempted: boolean;
  simulatedLstmScore?: number;

  overallScore: number; // Average of attempted best scores
  history: AttemptRecord[];
}

// Global in-memory storage fallback for local dev / non-Redis environments
const globalStore = globalThis as unknown as {
  __dtu_globalRecords?: Map<string, StudentRecord>;
  __dtu_deviceMap?: Map<string, string>;
  __dtu_ipMap?: Map<string, { rollNumber: string; deviceId: string }>;
  __dtu_accessLogs?: AccessLogEntry[];
  __dtu_aiDetections?: AiDetectionRecord[];
  __dtu_errorLogs?: ErrorLogEntry[];
  __dtu_rateLimits?: Map<string, { count: number; resetAt: number }>;
  __dtu_scanFails?: Map<string, { count: number; resetAt: number }>;
  __dtu_ipLocks?: Map<string, number>;
  __dtu_examLocked?: boolean;
  __dtu_examLockCache?: { locked: boolean; fetchedAt: number };
};

if (!globalStore.__dtu_globalRecords) {
  globalStore.__dtu_globalRecords = new Map<string, StudentRecord>();
}
if (!globalStore.__dtu_deviceMap) {
  globalStore.__dtu_deviceMap = new Map<string, string>();
}
if (!globalStore.__dtu_ipMap) {
  globalStore.__dtu_ipMap = new Map<string, { rollNumber: string; deviceId: string }>();
}
if (!globalStore.__dtu_accessLogs) {
  globalStore.__dtu_accessLogs = [];
}
if (!globalStore.__dtu_aiDetections) {
  globalStore.__dtu_aiDetections = [];
}
if (!globalStore.__dtu_errorLogs) {
  globalStore.__dtu_errorLogs = [];
}
if (!globalStore.__dtu_rateLimits) {
  globalStore.__dtu_rateLimits = new Map<string, { count: number; resetAt: number }>();
}
if (!globalStore.__dtu_scanFails) {
  globalStore.__dtu_scanFails = new Map<string, { count: number; resetAt: number }>();
}
if (!globalStore.__dtu_ipLocks) {
  globalStore.__dtu_ipLocks = new Map<string, number>();
}

const globalRecords = globalStore.__dtu_globalRecords;
const deviceToRollMap = globalStore.__dtu_deviceMap;
const ipToRollMap = globalStore.__dtu_ipMap;
const accessLogs = globalStore.__dtu_accessLogs;
const aiDetections = globalStore.__dtu_aiDetections;
const errorLogs = globalStore.__dtu_errorLogs;
const rateLimits = globalStore.__dtu_rateLimits;
const scanFails = globalStore.__dtu_scanFails;
const ipLocks = globalStore.__dtu_ipLocks;

function normalizeKey(roll: string): string {
  return roll ? roll.trim().toUpperCase().replace(/[\/\-\s]/g, "") : "";
}

function cleanEnvVal(val?: string | null): string {
  if (!val || typeof val !== "string") return "";
  return val.trim().replace(/^["']|["']$/g, "").trim();
}

// Upstash Redis / Vercel KV connection (auto-detected across all prefixes on Vercel)
function resolveRedisCredentials(): { url: string; token: string } | null {
  const potentialUrls = [
    cleanEnvVal(process.env.UPSTASH_REDIS_REST_URL),
    cleanEnvVal(process.env.STORAGE_UPSTASH_REDIS_REST_URL),
    cleanEnvVal(process.env.UPSTASH_REDIS_REST_API_URL),
    cleanEnvVal(process.env.KV_REST_API_URL),
    cleanEnvVal(process.env.STORAGE_KV_REST_API_URL),
    cleanEnvVal(process.env.STORAGE_REDIS_REST_URL),
    cleanEnvVal(process.env.STORAGE_REST_API_URL),
    cleanEnvVal(process.env.STORAGE_URL),
    cleanEnvVal(process.env.REDIS_URL),
  ];

  const potentialTokens = [
    cleanEnvVal(process.env.UPSTASH_REDIS_REST_TOKEN),
    cleanEnvVal(process.env.STORAGE_UPSTASH_REDIS_REST_TOKEN),
    cleanEnvVal(process.env.UPSTASH_REDIS_REST_API_TOKEN),
    cleanEnvVal(process.env.KV_REST_API_TOKEN),
    cleanEnvVal(process.env.STORAGE_KV_REST_API_TOKEN),
    cleanEnvVal(process.env.STORAGE_REDIS_REST_TOKEN),
    cleanEnvVal(process.env.STORAGE_REST_API_TOKEN),
    cleanEnvVal(process.env.STORAGE_TOKEN),
    cleanEnvVal(process.env.REDIS_TOKEN),
  ];

  let url = potentialUrls.find((u) => u && u.startsWith("http"));
  let token = potentialTokens.find((t) => t && t.length > 10);

  // Dynamic discovery across all process.env keys (covers custom Vercel integration prefixes)
  if (!url || !token) {
    for (const [key, rawVal] of Object.entries(process.env)) {
      const val = cleanEnvVal(rawVal);
      if (!url && val.startsWith("https://") && (key.includes("REDIS") || key.includes("KV") || key.includes("STORAGE") || key.includes("UPSTASH"))) {
        url = val;
      }
      if (!token && val.length > 20 && (key.includes("TOKEN") || key.includes("KEY")) && (key.includes("REDIS") || key.includes("KV") || key.includes("STORAGE") || key.includes("UPSTASH"))) {
        token = val;
      }
    }
  }

  if (url && token) {
    return { url, token };
  }
  return null;
}

let redisConfig = resolveRedisCredentials();
let redis = redisConfig
  ? new Redis({ url: redisConfig.url, token: redisConfig.token })
  : null;

function getRedisClient(): Redis | null {
  if (redis) return redis;
  const cfg = resolveRedisCredentials();
  if (cfg) {
    redisConfig = cfg;
    redis = new Redis({ url: cfg.url, token: cfg.token });
    return redis;
  }
  return null;
}

// Circuit breaker for Upstash Redis to prevent serverless stalls when quota is exceeded or DB is suspended
let redisCircuitOpenUntil = 0;
let consecutiveRedisErrors = 0;
let lastRedisErrorMsg: string | null = null;

export function isRedisAvailable(): boolean {
  const client = getRedisClient();
  if (!client) return false;
  const now = Date.now();
  if (now < redisCircuitOpenUntil) return false;
  // Circuit breaker cooldown elapsed: half-open probe
  if (redisCircuitOpenUntil > 0) {
    redisCircuitOpenUntil = 0;
    consecutiveRedisErrors = 0;
  }
  return true;
}

export function recordRedisSuccess(): void {
  consecutiveRedisErrors = 0;
  redisCircuitOpenUntil = 0;
}

export function recordRedisFailure(err: any): void {
  consecutiveRedisErrors++;
  const msg = String(err?.message || err || "").toLowerCase();
  lastRedisErrorMsg = msg;

  const isHardQuotaOrSuspension =
    msg.includes("max daily request") ||
    msg.includes("quota exceeded") ||
    msg.includes("payment required") ||
    msg.includes("account suspended") ||
    msg.includes("unauthorized") ||
    msg.includes("forbidden") ||
    msg.includes("plan limit") ||
    msg.includes("please upgrade");

  if (isHardQuotaOrSuspension) {
    redisCircuitOpenUntil = Date.now() + 60_000;
    console.warn(`[Upstash Circuit Breaker] Redis hard limit or auth issue (${msg}). Cooling down for 60s.`);
  } else if (consecutiveRedisErrors >= 8) {
    redisCircuitOpenUntil = Date.now() + 15_000;
    console.warn(`[Upstash Circuit Breaker] ${consecutiveRedisErrors} consecutive Redis errors (${msg}). Cooling down for 15s.`);
  }
}

function sanitizeRecord(student?: StudentRecord): StudentRecord | undefined {
  if (!student) return student;
  if (Array.isArray(student.history)) {
    student.history = student.history.map((h: any) => {
      if (h?.details && typeof h.details === "object") {
        const { targetCoord, ...cleanDetails } = h.details;
        return { ...h, details: cleanDetails };
      }
      return h;
    });
  }
  // Maintain systemAttemptNumber sequentially across attempts and resets
  if (!student.systemAttemptNumber || student.systemAttemptNumber < 1) {
    student.systemAttemptNumber = Math.max(1, (student.aiPenaltyCycles || 0) + 1);
  }

  // Composite score won't be calculated for the system attempt where the student didn't attempt all the labs
  const allAttempted = Boolean(student.ganAttempted && student.vaeAttempted && student.lstmAttempted);
  if (!allAttempted) {
    const penalty = (student.aiPenaltyCycles || 0) * 5;
    student.overallScore = penalty > 0 ? -penalty : 0;
  }

  return student;
}

export function summarizeStudent(s: StudentRecord): StudentRecord {
  return {
    ...s,
    photoBase64: undefined,
    lab1ImageBase64: undefined,
    generatedArtworkBase64: undefined,
    hasPhoto: Boolean(s.photoBase64 || (s.allFacePhotos && s.allFacePhotos.length > 0)),
    hasLab1Image: Boolean(s.lab1ImageBase64 || (s.allLab1Images && s.allLab1Images.length > 0)),
    allFacePhotos: (s.allFacePhotos || []).map((p) => ({
      id: p.id,
      timestamp: p.timestamp,
      systemAttemptNumber: p.systemAttemptNumber,
      eventType: p.eventType,
      photoBase64: "",
    })),
    allLab1Images: (s.allLab1Images || []).map((img) => ({
      id: img.id,
      timestamp: img.timestamp,
      attemptNumber: img.attemptNumber,
      systemAttemptNumber: img.systemAttemptNumber,
      score: img.score,
      promptText: img.promptText,
      effectiveScore: img.effectiveScore,
      imageBase64: "",
    })),
    history: (s.history || []).map((h: any) => {
      if (!h?.details) return h;
      const { submittedImageBase64, ...cleanDetails } = h.details;
      return { ...h, details: cleanDetails };
    }),
  } as unknown as StudentRecord;
}

async function invalidateStudentsSummary(): Promise<void> {
  if (isRedisAvailable()) {
    try {
      await redis!.del("dtu:all_students_summary");
    } catch {}
  }
}

export const Storage = {
  getRedisInfo(): {
    connected: boolean;
    isConfigured: boolean;
    urlHost?: string | null;
    isCircuitOpen?: boolean;
    circuitRemainingSeconds?: number;
    lastError?: string | null;
    detectedEnvKeys?: string[];
  } {
    const detected: string[] = [];
    for (const k of Object.keys(process.env)) {
      if (k.includes("REDIS") || k.includes("KV") || k.includes("UPSTASH") || k.includes("STORAGE") || k.includes("GEMINI")) {
        detected.push(k);
      }
    }
    const isConfigured = Boolean(redisConfig?.url && redisConfig?.token);
    const isCircuitOpen = Date.now() < redisCircuitOpenUntil;
    return {
      connected: isConfigured && !isCircuitOpen,
      isConfigured,
      urlHost: redisConfig?.url ? new URL(redisConfig.url).hostname : null,
      isCircuitOpen,
      circuitRemainingSeconds: isCircuitOpen ? Math.max(0, Math.ceil((redisCircuitOpenUntil - Date.now()) / 1000)) : 0,
      lastError: lastRedisErrorMsg,
      detectedEnvKeys: detected,
    };
  },

  async getExamLocked(bypassCache = false): Promise<boolean> {
    const EXAM_LOCK_KEY = "dtu:exam_locked";
    const CACHE_TTL_MS = 5000;
    const now = Date.now();
    const cached = globalStore.__dtu_examLockCache;

    if (!bypassCache && cached && now - cached.fetchedAt < CACHE_TTL_MS) {
      return cached.locked;
    }

    if (isRedisAvailable()) {
      try {
        const val = await redis!.get<boolean | string>(EXAM_LOCK_KEY);
        recordRedisSuccess();
        const locked = val === true || val === "true";
        globalStore.__dtu_examLocked = locked;
        globalStore.__dtu_examLockCache = { locked, fetchedAt: now };
        return locked;
      } catch (e) {
        recordRedisFailure(e);
        console.error("Redis getExamLocked error, falling back to memory:", e);
      }
    }

    return Boolean(globalStore.__dtu_examLocked);
  },

  async setExamLocked(locked: boolean): Promise<boolean> {
    const EXAM_LOCK_KEY = "dtu:exam_locked";
    globalStore.__dtu_examLocked = locked;
    globalStore.__dtu_examLockCache = { locked, fetchedAt: Date.now() };

    if (isRedisAvailable()) {
      try {
        await redis!.set(EXAM_LOCK_KEY, locked ? "true" : "false");
        recordRedisSuccess();
      } catch (e) {
        recordRedisFailure(e);
        console.error("Redis setExamLocked error:", e);
      }
    }

    return locked;
  },
  async getStudent(rollNumber: string): Promise<StudentRecord | undefined> {
    if (!rollNumber) return undefined;
    const clean = rollNumber.trim().toUpperCase();
    const normalized = normalizeKey(clean);

    if (isRedisAvailable()) {
      try {
        // 1. Primary lookup: canonical normalized key
        let student = await redis!.get<StudentRecord>(`dtu:student:${normalized}`);
        if (student) {
          recordRedisSuccess();
          return sanitizeRecord(student);
        }

        // 2. Legacy lookup: non-normalized key
        if (clean !== normalized) {
          student = await redis!.get<StudentRecord>(`dtu:student:${clean}`);
          if (student) {
            // Migrate to canonical key and purge non-canonical duplicate
            await redis!.set(`dtu:student:${normalized}`, student);
            await redis!.del(`dtu:student:${clean}`);
            await redis!.srem("dtu:all_rolls", clean);
            await redis!.sadd("dtu:all_rolls", normalized);
            recordRedisSuccess();
            return sanitizeRecord(student);
          }
        }

        // 3. Scan allRolls as fallback
        const allRolls = (await redis!.smembers("dtu:all_rolls")) || [];
        for (const r of allRolls) {
          if (normalizeKey(r as string) === normalized) {
            const found = await redis!.get<StudentRecord>(`dtu:student:${r}`);
            if (found) {
              await redis!.set(`dtu:student:${normalized}`, found);
              if (r !== normalized) {
                await redis!.del(`dtu:student:${r}`);
                await redis!.srem("dtu:all_rolls", r);
                await redis!.sadd("dtu:all_rolls", normalized);
              }
              recordRedisSuccess();
              return sanitizeRecord(found);
            }
          }
        }
        recordRedisSuccess();
      } catch (e) {
        recordRedisFailure(e);
        console.error("Redis getStudent error, falling back to memory:", e);
      }
    }

    if (globalRecords.has(normalized)) return sanitizeRecord(globalRecords.get(normalized));
    if (globalRecords.has(clean)) return sanitizeRecord(globalRecords.get(clean));
    for (const [key, val] of globalRecords.entries()) {
      if (normalizeKey(key) === normalized) return sanitizeRecord(val);
    }
    return undefined;
  },

  async getAllStudents(): Promise<StudentRecord[]> {
    const existingMap = new Map<string, StudentRecord>();

    if (isRedisAvailable()) {
      try {
        // 1. Fast-path: Check lightweight cached summary index (<80KB payload, 0 base64 images)
        const cachedSummary = await redis!.get<StudentRecord[]>("dtu:all_students_summary");
        if (Array.isArray(cachedSummary) && cachedSummary.length > 0) {
          recordRedisSuccess();
          for (const s of cachedSummary) {
            const clean = sanitizeRecord(s);
            if (clean) existingMap.set(normalizeKey(clean.rollNumber), clean);
          }
          return Array.from(existingMap.values()).sort(
            (a, b) => (b.overallScore || 0) - (a.overallScore || 0)
          );
        }

        let rawRolls = (await redis!.smembers("dtu:all_rolls")) || [];
        if (rawRolls.length === 0) {
          try {
            const keys = await redis!.keys("dtu:student:*");
            for (const k of keys) {
              const r = k.replace("dtu:student:", "");
              rawRolls.push(r);
              await redis!.sadd("dtu:all_rolls", r);
            }
          } catch (e) {
            // Ignore scan failure
          }
        }

        // Deduplicate rolls by normalizedKey
        const uniqueRolls = Array.from(new Set(rawRolls.map((r) => normalizeKey(r as string)))).filter(Boolean);

        if (uniqueRolls.length > 0) {
          const keys = uniqueRolls.map((roll) => `dtu:student:${roll}`);
          // Fetch concurrently in safe batches of 5 using individual gets (prevents Upstash REST payload limit errors)
          const records: (StudentRecord | null)[] = [];
          const BATCH_SIZE = 5;
          for (let i = 0; i < keys.length; i += BATCH_SIZE) {
            const batchKeys = keys.slice(i, i + BATCH_SIZE);
            const batchResults = await Promise.all(
              batchKeys.map(async (ck) => {
                try {
                  return await redis!.get<StudentRecord>(ck);
                } catch {
                  return null;
                }
              })
            );
            records.push(...batchResults);
          }
          if (Array.isArray(records)) {
            for (let i = 0; i < records.length; i++) {
              let st = records[i];
              const normRoll = uniqueRolls[i];
              // If not found under canonical key, search legacy keys and migrate
              if (!st) {
                const legacyCandidates = rawRolls.filter(
                  (r) => normalizeKey(r as string) === normRoll && (r as string) !== normRoll
                );
                for (const leg of legacyCandidates) {
                  const legRecord = await redis!.get<StudentRecord>(`dtu:student:${leg}`);
                  if (legRecord) {
                    st = legRecord;
                    await redis!.set(`dtu:student:${normRoll}`, legRecord);
                    await redis!.del(`dtu:student:${leg}`);
                    await redis!.srem("dtu:all_rolls", leg);
                    await redis!.sadd("dtu:all_rolls", normRoll);
                    break;
                  }
                }
              }
              if (st) {
                const clean = sanitizeRecord(st);
                if (clean) {
                  const normKey = normalizeKey(clean.rollNumber);
                  const prior = existingMap.get(normKey);
                  // Keep the most recently updated record (or the first found)
                  if (!prior) {
                    existingMap.set(normKey, clean);
                  } else {
                    const priorTime = prior.lastActive ? new Date(prior.lastActive).getTime() : new Date(prior.startedAt || 0).getTime();
                    const cleanTime = clean.lastActive ? new Date(clean.lastActive).getTime() : new Date(clean.startedAt || 0).getTime();
                    if (cleanTime >= priorTime) {
                      existingMap.set(normKey, clean);
                    }
                  }
                }
              }
            }
          }
        }
        recordRedisSuccess();
      } catch (e) {
        recordRedisFailure(e);
        console.error("Redis getAllStudents error, falling back to memory:", e);
      }
    }

    // Merge in-memory records
    for (const [, st] of globalRecords.entries()) {
      const clean = sanitizeRecord(st);
      if (clean && !existingMap.has(normalizeKey(clean.rollNumber))) {
        existingMap.set(normalizeKey(clean.rollNumber), clean);
      }
    }

    // Roster Maintenance: Ensure EVERY official student from ALLOWED_STUDENTS is always present in the database and list!
    for (const rosterStudent of ALLOWED_STUDENTS) {
      const norm = normalizeKey(rosterStudent.rollNumber);
      if (!existingMap.has(norm)) {
        const freshRecord: StudentRecord = {
          rollNumber: rosterStudent.rollNumber,
          studentName: rosterStudent.studentName,
          deviceId: "unassigned",
          ipAddress: "unassigned",
          userAgent: "unassigned",
          startedAt: new Date().toISOString(),
          lastActive: new Date().toISOString(),
          photoBase64: "",
          allFacePhotos: [],
          allLab1Images: [],
          strikes: 0,
          isFlagged: false,
          ganScore: 0,
          ganAttempts: 0,
          ganAttempted: false,
          simulatedGanScore: 0,
          vaeScore: 0,
          vaeAttempts: 0,
          vaeAttempted: false,
          simulatedVaeScore: 0,
          lstmScore: 0,
          lstmAttempts: 0,
          lstmAttempted: false,
          simulatedLstmScore: 0,
          overallScore: 0,
          history: [],
          systemAttemptNumber: 1,
          cumulativePenaltyMarks: 0,
          flaggedLabs: [],
        };
        existingMap.set(norm, freshRecord);
        globalRecords.set(rosterStudent.rollNumber.trim().toUpperCase(), freshRecord);
        if (redis) {
          try {
            await redis.set(`dtu:student:${rosterStudent.rollNumber.trim().toUpperCase()}`, freshRecord);
            await redis.sadd("dtu:all_rolls", rosterStudent.rollNumber.trim().toUpperCase());
          } catch (e) {}
        }
      }
    }

    const finalStudents = Array.from(existingMap.values()).sort(
      (a, b) => (b.overallScore || 0) - (a.overallScore || 0)
    );

    // Cache lightweight summary with 20s TTL to prevent massive repeated base64 downloads from Upstash
    if (isRedisAvailable()) {
      try {
        const summaryList = finalStudents.map(summarizeStudent);
        await redis!.set("dtu:all_students_summary", summaryList, { ex: 20 });
      } catch {}
    }

    return finalStudents;
  },

  async isDeviceAssigned(
    deviceId: string,
    rollNumber: string
  ): Promise<{ locked: boolean; assignedTo?: string }> {
    const res = await Storage.isDeviceOrIpAssigned(deviceId, "", rollNumber);
    return { locked: res.locked, assignedTo: res.assignedTo };
  },

  async isDeviceOrIpAssigned(
    deviceId: string,
    ipAddress: string,
    rollNumber: string
  ): Promise<{
    locked: boolean;
    reasonType?: "SAME_DEVICE" | "SAME_IP_ANOTHER_DEVICE" | "STUDENT_ALREADY_BOUND_TO_DIFFERENT_DEVICE";
    assignedTo?: string;
  }> {
    const cleanRoll = rollNumber.trim().toUpperCase();
    const cleanIp = ipAddress ? ipAddress.trim() : "";

    // 0. Dedicated Testing Accounts Bypass Device Locking for rapid testing/evaluation
    if (isTestRoll(cleanRoll)) {
      return { locked: false };
    }

    // 1. Student-to-Device Guard (Strict One Student = One Device Only)
    // If this candidate has already entered the exam on Device A, they are permanently locked to Device A.
    // They are strictly forbidden from opening/continuing the exam on Device B later on!
    const existingStudent = await Storage.getStudent(cleanRoll);
    if (
      existingStudent &&
      existingStudent.deviceId &&
      existingStudent.deviceId !== "unassigned" &&
      existingStudent.deviceId !== deviceId
    ) {
      // Same-IP Candidate Resumption:
      // If the candidate is connecting from the EXACT same IP address as their registered session,
      // this is a browser fingerprint hash variance on page reload (e.g. browser zoom, GPU switch, canvas reinit)
      // on the candidate's same physical laptop. Allow them to reconnect seamlessly from their home network!
      const isSameIp = cleanIp && existingStudent.ipAddress && cleanIp !== "unknown" && cleanIp === existingStudent.ipAddress;
      if (isSameIp) {
        console.log(`[DeviceCheck] Same-IP session reload for ${cleanRoll} (${cleanIp}): Prior [${existingStudent.deviceId}] vs Current [${deviceId}]. Permitting session continuation.`);
      } else {
        return {
          locked: true,
          reasonType: "STUDENT_ALREADY_BOUND_TO_DIFFERENT_DEVICE",
          assignedTo: existingStudent.deviceId,
        };
      }
    }

    // 2. Device Hardware Check (Same Laptop / Browser session)
    let assignedDeviceRoll: string | undefined;
    if (redis) {
      try {
        assignedDeviceRoll = (await redis.get<string>(`dtu:device:${deviceId}`)) || undefined;
      } catch (e) {
        console.error("Redis isDeviceAssigned error:", e);
      }
    }
    if (!assignedDeviceRoll) {
      assignedDeviceRoll = deviceToRollMap.get(deviceId);
    }

    // Additional scan of globalRecords for any registered student with this deviceId
    if (!assignedDeviceRoll) {
      for (const [stRoll, st] of globalRecords.entries()) {
        if (st.deviceId === deviceId && normalizeKey(stRoll) !== normalizeKey(cleanRoll)) {
          assignedDeviceRoll = stRoll;
          break;
        }
      }
    }

    if (assignedDeviceRoll && normalizeKey(assignedDeviceRoll) !== normalizeKey(cleanRoll)) {
      // If the previously bound roll was a test account, don't lock
      if (!isTestRoll(assignedDeviceRoll)) {
        // Check if the prior student bound to this device has actually attempted or submitted the exam
        const priorStudent = await Storage.getStudent(assignedDeviceRoll);
        const hasActuallyAttempted = priorStudent && (
          priorStudent.ganAttempted ||
          priorStudent.vaeAttempted ||
          priorStudent.lstmAttempted ||
          (priorStudent.history && priorStudent.history.length > 0)
        );

        if (hasActuallyAttempted) {
          return {
            locked: true,
            reasonType: "SAME_DEVICE",
            assignedTo: assignedDeviceRoll,
          };
        }
      }
    }

    // 2. Home Wi-Fi Network Multi-Laptop Guard
    // Since all students are taking the exam remotely from their respective homes,
    // no two distinct real DTU students share the exact same home Wi-Fi IP address.
    // If Student A completes their exam at home, and then another student attempts from that same Wi-Fi on a different laptop:
    // Block Student B (while dedicated test accounts remain exempt so instructor testing is smooth).
    if (cleanIp && cleanIp !== "unknown" && cleanIp !== "127.0.0.1" && cleanIp !== "::1") {
      let assignedIpData: { rollNumber: string; deviceId: string } | undefined;
      if (redis) {
        try {
          assignedIpData = (await redis.get<{ rollNumber: string; deviceId: string }>(`dtu:ip:${cleanIp}`)) || undefined;
        } catch (e) {
          console.error("Redis isIpAssigned error:", e);
        }
      }
      if (!assignedIpData) {
        assignedIpData = ipToRollMap.get(cleanIp);
      }

      if (assignedIpData && normalizeKey(assignedIpData.rollNumber) !== normalizeKey(cleanRoll)) {
        // Enforce lock ONLY between real candidates (test accounts never block and are never blocked)
        if (!isTestRoll(assignedIpData.rollNumber) && !isTestRoll(cleanRoll)) {
          const priorStudent = await Storage.getStudent(assignedIpData.rollNumber);
          const hasActuallyAttempted = priorStudent && (
            priorStudent.ganAttempted ||
            priorStudent.vaeAttempted ||
            priorStudent.lstmAttempted ||
            (priorStudent.history && priorStudent.history.length > 0)
          );

          if (hasActuallyAttempted) {
            if (assignedIpData.deviceId && assignedIpData.deviceId !== deviceId) {
              return {
                locked: true,
                reasonType: "SAME_IP_ANOTHER_DEVICE",
                assignedTo: assignedIpData.rollNumber,
              };
            }
          }
        }
      }
    }

    return { locked: false };
  },

  async registerSession(record: {
    rollNumber: string;
    studentName: string;
    assignedPuzzleKey?: string;
    deviceId: string;
    ipAddress: string;
    userAgent: string;
    photoBase64?: string;
    startedAt?: string;
  }): Promise<StudentRecord> {
    const cleanRoll = record.rollNumber.trim().toUpperCase();
    const canonicalKey = normalizeKey(cleanRoll);

    let existing = await Storage.getStudent(cleanRoll);
    if (existing) {
      if (record.assignedPuzzleKey && !existing.assignedPuzzleKey) {
        existing.assignedPuzzleKey = record.assignedPuzzleKey;
      }
      if (record.photoBase64) {
        existing.photoBase64 = record.photoBase64;
        if (!existing.allFacePhotos) existing.allFacePhotos = [];
        existing.allFacePhotos.push({
          id: "face_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
          photoBase64: record.photoBase64,
          timestamp: new Date().toISOString(),
          systemAttemptNumber: existing.systemAttemptNumber || 1,
          eventType: existing.allFacePhotos.length === 0 ? "INITIAL_REGISTRATION" : "SESSION_RECONNECT",
        });
      }
      if (!existing.systemAttemptNumber) existing.systemAttemptNumber = 1;
      if (!existing.allFacePhotos) existing.allFacePhotos = [];
      if (!existing.allLab1Images) existing.allLab1Images = [];
      // Maintain strict One Student = One Device binding: never overwrite a previously assigned device
      if (!existing.deviceId || existing.deviceId === "unassigned") {
        existing.deviceId = record.deviceId;
      }
      existing.ipAddress = record.ipAddress;
      existing.userAgent = record.userAgent;

      // Always bind device and IP mapping for existing students (bind canonical AND observed deviceId)
      deviceToRollMap.set(existing.deviceId, cleanRoll);
      deviceToRollMap.set(existing.deviceId, canonicalKey);
      if (record.deviceId && record.deviceId !== existing.deviceId) {
        deviceToRollMap.set(record.deviceId, cleanRoll);
        deviceToRollMap.set(record.deviceId, canonicalKey);
      }
      if (record.ipAddress && record.ipAddress !== "unknown") {
        ipToRollMap.set(record.ipAddress, {
          rollNumber: cleanRoll,
          deviceId: existing.deviceId,
        });
      }

      if (redis) {
        try {
          await redis.set(`dtu:student:${canonicalKey}`, existing);
          await redis.set(`dtu:device:${existing.deviceId}`, canonicalKey);
          if (record.deviceId && record.deviceId !== existing.deviceId) {
            await redis.set(`dtu:device:${record.deviceId}`, canonicalKey);
          }
          if (cleanRoll !== canonicalKey) {
            await redis.del(`dtu:student:${cleanRoll}`);
            await redis.srem("dtu:all_rolls", cleanRoll);
          }
          if (record.ipAddress && record.ipAddress !== "unknown") {
            await redis.set(`dtu:ip:${record.ipAddress}`, {
              rollNumber: canonicalKey,
              deviceId: record.deviceId,
            });
          }
          await redis.sadd("dtu:all_rolls", canonicalKey);
        } catch (e) {
          console.error("Redis session update error:", e);
        }
      }

      globalRecords.set(canonicalKey, existing);
      globalRecords.set(cleanRoll, existing);
      return existing;
    }

    const newRecord: StudentRecord = {
      rollNumber: cleanRoll,
      studentName: record.studentName.trim(),
      assignedPuzzleKey: record.assignedPuzzleKey,
      deviceId: record.deviceId,
      ipAddress: record.ipAddress,
      userAgent: record.userAgent,
      startedAt: record.startedAt || new Date().toISOString(),
      photoBase64: record.photoBase64,
      systemAttemptNumber: 1,
      allFacePhotos: record.photoBase64
        ? [
            {
              id: "face_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
              photoBase64: record.photoBase64,
              timestamp: new Date().toISOString(),
              systemAttemptNumber: 1,
              eventType: "INITIAL_REGISTRATION",
            },
          ]
        : [],
      allLab1Images: [],
      strikes: 0,
      isFlagged: false,
      aiPenaltyCycles: 0,

      ganScore: 0,
      ganAttempts: 0,
      ganAttempted: false,

      vaeScore: 0,
      vaeAttempts: 0,
      vaeAttempted: false,

      lstmScore: 0,
      lstmAttempts: 0,
      lstmAttempted: false,

      overallScore: 0,
      history: [],
    };

    if (redis) {
      try {
        await redis.set(`dtu:student:${canonicalKey}`, newRecord);
        await redis.set(`dtu:device:${record.deviceId}`, canonicalKey);
        if (record.ipAddress && record.ipAddress !== "unknown") {
          await redis.set(`dtu:ip:${record.ipAddress}`, {
            rollNumber: canonicalKey,
            deviceId: record.deviceId,
          });
        }
        await redis.sadd("dtu:all_rolls", canonicalKey);
        await invalidateStudentsSummary();
      } catch (e) {
        console.error("Redis registerSession error:", e);
      }
    }

    globalRecords.set(canonicalKey, newRecord);
    globalRecords.set(cleanRoll, newRecord);
    deviceToRollMap.set(record.deviceId, canonicalKey);
    if (record.ipAddress && record.ipAddress !== "unknown") {
      ipToRollMap.set(record.ipAddress, {
        rollNumber: canonicalKey,
        deviceId: record.deviceId,
      });
    }
    return newRecord;
  },

  async updatePhoto(rollNumber: string, photoBase64: string): Promise<StudentRecord | undefined> {
    const student = await Storage.getStudent(rollNumber);
    if (student) {
      student.photoBase64 = photoBase64;
      if (!student.allFacePhotos) student.allFacePhotos = [];
      student.allFacePhotos.push({
        id: "face_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
        photoBase64,
        timestamp: new Date().toISOString(),
        systemAttemptNumber: student.systemAttemptNumber || 1,
        eventType: "SESSION_RECONNECT",
      });
      if (student.allFacePhotos.length > 3) {
        student.allFacePhotos = student.allFacePhotos.slice(-3);
      }
      const canonicalKey = normalizeKey(student.rollNumber);
      if (redis) {
        try {
          await redis.set(`dtu:student:${canonicalKey}`, student);
          await redis.sadd("dtu:all_rolls", canonicalKey);
          if (student.rollNumber !== canonicalKey) {
            await redis.del(`dtu:student:${student.rollNumber}`);
          }
          await invalidateStudentsSummary();
        } catch (e) {
          console.error("Redis updatePhoto error:", e);
        }
      }
      globalRecords.set(canonicalKey, student);
      globalRecords.set(student.rollNumber.trim().toUpperCase(), student);
    }
    return student;
  },

  /**
   * Human-paced evaluation cooldown check (Anti-Script Rate Limit).
   * Prevents automated scripts from rapidly brute-forcing or iterating on labs.
   * If requests arrive with sub-human latency (<8s), flags as an automated burst.
   */
  async checkEvaluationCooldown(
    rollNumber: string,
    lab: "gan" | "vae" | "lstm",
    minSeconds = 30
  ): Promise<{ allowed: boolean; remainingSeconds: number; isBurst: boolean }> {
    const cleanRoll = rollNumber.trim().toUpperCase();
    const key = `dtu:cooldown:${cleanRoll}:${lab}`;
    const now = Date.now();

    let lastTime: number | null = null;
    if (redis) {
      try {
        const val = await redis.get<number>(key);
        if (val) lastTime = Number(val);
      } catch (e) {
        console.error("Redis cooldown check error:", e);
      }
    }
    if (!lastTime) {
      lastTime = (globalStore as any)[key] || null;
    }

    if (lastTime) {
      const elapsedSeconds = Math.floor((now - lastTime) / 1000);
      if (elapsedSeconds < minSeconds) {
        const remainingSeconds = minSeconds - elapsedSeconds;
        const isBurst = elapsedSeconds < 8;
        return { allowed: false, remainingSeconds, isBurst };
      }
    }

    // Update cooldown record
    if (redis) {
      try {
        await redis.set(key, now, { ex: minSeconds * 2 });
      } catch (e) {
        // ignore
      }
    }
    (globalStore as any)[key] = now;

    return { allowed: true, remainingSeconds: 0, isBurst: false };
  },

  async recordAttempt(
    rollNumber: string,
    component: "gan" | "vae" | "lstm",
    score: number,
    details?: any
  ): Promise<StudentRecord> {
    const cleanRoll = rollNumber.trim().toUpperCase();
    let student = await Storage.getStudent(cleanRoll);

    if (!student || !student.photoBase64) {
      throw new Error(
        `UNAUTHORIZED_ATTEMPT: Candidate '${cleanRoll}' has not completed official live identity photo verification. Direct programmatic API calls without an active session are strictly prohibited.`
      );
    }

    const sanitizedDetails = { ...(details || {}) };
    if (sanitizedDetails.submittedImageBase64) {
      delete sanitizedDetails.submittedImageBase64;
    }

    const attempt: AttemptRecord = {
      component,
      score,
      timestamp: new Date().toISOString(),
      details: {
        ...sanitizedDetails,
        systemAttemptNumber: details?.systemAttemptNumber || student.systemAttemptNumber || 1,
      },
    };
    student.history.push(attempt);
    if (student.history.length > 25) {
      student.history = student.history.slice(-25);
    }

    if (component === "gan") {
      student.ganAttempts += 1;
      student.ganAttempted = true;
      if (details?.isAiCanaryTriggered || details?.isAiDetected) {
        student.ganScore = 0;
        student.simulatedGanScore = Math.max(student.simulatedGanScore || 0, details?.simulatedUserScore || 100);
      } else if (score > student.ganScore) {
        student.ganScore = score;
        student.simulatedGanScore = Math.max(student.simulatedGanScore || 0, score);
      } else {
        student.simulatedGanScore = Math.max(student.simulatedGanScore || 0, score);
      }
      if (details?.submittedImageBase64) {
        student.lab1ImageBase64 = details.submittedImageBase64;
        if (!student.allLab1Images) student.allLab1Images = [];
        student.allLab1Images.push({
          id: "lab1_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
          imageBase64: details.submittedImageBase64,
          timestamp: new Date().toISOString(),
          attemptNumber: student.ganAttempts,
          systemAttemptNumber: student.systemAttemptNumber || 1,
          score,
          promptText: details.promptText,
          effectiveScore: details.effectiveScore,
        });
        if (student.allLab1Images.length > 10) {
          student.allLab1Images = student.allLab1Images.slice(-10);
        }
      }
    } else if (component === "vae") {
      student.vaeAttempts += 1;
      student.vaeAttempted = true;
      if (details?.isAiCanaryTriggered || details?.isAiDetected || details?.trapType) {
        student.vaeScore = 0;
        student.simulatedVaeScore = Math.max(student.simulatedVaeScore || 0, details?.simulatedUserScore || 100);
      } else if (score > student.vaeScore) {
        student.vaeScore = score;
        student.simulatedVaeScore = Math.max(student.simulatedVaeScore || 0, score);
      } else {
        student.simulatedVaeScore = Math.max(student.simulatedVaeScore || 0, score);
      }
    } else if (component === "lstm") {
      student.lstmAttempts += 1;
      student.lstmAttempted = true;
      if (details?.isAiDetected) {
        student.lstmScore = 0;
        student.simulatedLstmScore = Math.max(student.simulatedLstmScore || 0, details?.simulatedUserScore || 100);
      } else if (score > student.lstmScore) {
        student.lstmScore = score;
        student.simulatedLstmScore = Math.max(student.simulatedLstmScore || 0, score);
      } else {
        student.simulatedLstmScore = Math.max(student.simulatedLstmScore || 0, score);
      }
    }

    const allAttempted = Boolean(student.ganAttempted && student.vaeAttempted && student.lstmAttempted);

    if (!allAttempted) {
      // Composite score won't be calculated for the system attempt where the student didn't attempt all the labs
      if (student.isFlagged) {
        const penalty = ((student.aiPenaltyCycles || 0) + 1) * 5;
        student.overallScore = -penalty;
      } else {
        const penalty = (student.aiPenaltyCycles || 0) * 5;
        student.overallScore = penalty > 0 ? -penalty : 0;
      }
    } else {
      // All 3 labs completed!
      if (student.isFlagged) {
        // AI detection triggered: all module marks are revoked to 0 and flat penalty applied
        student.ganScore = 0;
        student.vaeScore = 0;
        student.lstmScore = 0;
        student.simulatedGanScore = 0;
        student.simulatedVaeScore = 0;
        student.simulatedLstmScore = 0;
        const penalty = ((student.aiPenaltyCycles || 0) + 1) * 5;
        student.overallScore = -penalty;
      } else {
        const penalty = (student.aiPenaltyCycles || 0) * 5;
        const rawAverage = Math.round((student.ganScore + student.vaeScore + student.lstmScore) / 3);
        student.overallScore = rawAverage - penalty;
      }
    }

    const canonicalKey = normalizeKey(cleanRoll);
    if (redis) {
      try {
        await redis.set(`dtu:student:${canonicalKey}`, student);
        await redis.sadd("dtu:all_rolls", canonicalKey);
        if (cleanRoll !== canonicalKey) {
          await redis.del(`dtu:student:${cleanRoll}`);
          await redis.srem("dtu:all_rolls", cleanRoll);
        }
        await invalidateStudentsSummary();
      } catch (e) {
        console.error("Redis recordAttempt error:", e);
      }
    }

    globalRecords.set(canonicalKey, student);
    globalRecords.set(cleanRoll, student);
    return student;
  },

  async resetStudentSessionForRetry(rollNumber: string): Promise<StudentRecord | undefined> {
    const cleanRoll = rollNumber.trim().toUpperCase();
    const student = await Storage.getStudent(cleanRoll);
    if (!student) return undefined;

    // Prevent double-click race condition: if already reset with 0 attempts made in this cycle and not currently flagged, do not increment again
    const hasAttemptsInCurrentCycle = Boolean(student.ganAttempted || student.vaeAttempted || student.lstmAttempted);
    if (!hasAttemptsInCurrentCycle && !student.isFlagged) {
      return student;
    }

    const canonicalKey = normalizeKey(cleanRoll);

    // If AI was detected during this completed cycle, record 1 AI attempt cycle penalty
    if (student.isFlagged) {
      student.aiPenaltyCycles = (student.aiPenaltyCycles || 0) + 1;
      student.isFlagged = false;
      student.flagReason = undefined;
    }

    // Advance system attempt counter sequentially for the new exam cycle
    const prevSys = student.systemAttemptNumber || 1;
    student.systemAttemptNumber = Math.max(prevSys + 1, (student.aiPenaltyCycles || 0) + 1);

    // Reset flagged labs so the new attempt cycle starts completely fresh
    student.flaggedLabs = [];

    // Reset module scores and attempt counters for fresh manual retry
    student.ganScore = 0;
    student.ganAttempted = false;
    student.ganAttempts = 0;
    student.simulatedGanScore = 0;
    student.vaeScore = 0;
    student.vaeAttempted = false;
    student.vaeAttempts = 0;
    student.simulatedVaeScore = 0;
    student.lstmScore = 0;
    student.lstmAttempted = false;
    student.lstmAttempts = 0;
    student.simulatedLstmScore = 0;

    // When reset after a flagged cycle, ensure penalty cycle is at least 1 and score is -5
    student.aiPenaltyCycles = Math.max(1, student.aiPenaltyCycles || 1);
    const penalty = student.aiPenaltyCycles * 5;
    student.overallScore = -penalty;

    if (redis) {
      try {
        await redis.set(`dtu:student:${canonicalKey}`, student);
        await redis.sadd("dtu:all_rolls", canonicalKey);
        if (cleanRoll !== canonicalKey) {
          await redis.del(`dtu:student:${cleanRoll}`);
          await redis.srem("dtu:all_rolls", cleanRoll);
        }
        await invalidateStudentsSummary();
      } catch (e) {
        console.error("Redis resetStudentSessionForRetry error:", e);
      }
    }
    globalRecords.set(canonicalKey, student);
    globalRecords.set(cleanRoll, student);
    return student;
  },

  async flagStudent(
    rollNumber: string,
    reason: string,
    labName?: string,
    auditDetails?: any
  ): Promise<StudentRecord | undefined> {
    const student = await Storage.getStudent(rollNumber);
    if (student) {
      student.isFlagged = true;
      student.flagReason = reason;

      const lab = labName || (
        reason.includes("GAN") ? "Lab 1 (GAN Image Synthesis)" :
        reason.includes("VAE") || reason.includes("HONEYPOT") || reason.includes("coordinate") || reason.includes("ZERO_EXPLORATION") ? "Lab 2 (VAE Latent Exploration)" :
        reason.includes("LSTM") ? "Lab 3 (LSTM Recurrent Gate)" :
        "General Examination Proctoring"
      );

      if (!student.flaggedLabs) student.flaggedLabs = [];
      if (!student.flaggedLabs.includes(lab)) {
        student.flaggedLabs.push(lab);
      }

      // The penalty attempt is purely marked as -5 only (not score - 5)!
      const penalty = ((student.aiPenaltyCycles || 0) + 1) * 5;
      student.overallScore = -penalty; // Purely -5 only!

      const canonicalKey = normalizeKey(student.rollNumber);
      if (redis) {
        try {
          await redis.set(`dtu:student:${canonicalKey}`, student);
          await redis.sadd("dtu:all_rolls", canonicalKey);
          if (student.rollNumber !== canonicalKey) {
            await redis.del(`dtu:student:${student.rollNumber}`);
            await redis.srem("dtu:all_rolls", student.rollNumber);
          }
          await invalidateStudentsSummary();
        } catch (e) {
          console.error("Redis flagStudent error:", e);
        }
      }
      globalRecords.set(canonicalKey, student);
      globalRecords.set(student.rollNumber.trim().toUpperCase(), student);

      // Record detailed event in AI Detection registry
      const labAttemptsRaw = lab.includes("Lab 1")
        ? student.ganAttempts
        : lab.includes("Lab 2")
        ? student.vaeAttempts
        : student.lstmAttempts;
      const currentLabAttempt = Math.max(1, Number(labAttemptsRaw) || 1);

      await Storage.recordAiDetection({
        rollNumber: student.rollNumber,
        studentName: student.studentName,
        labName: lab,
        detectionReason: reason,
        systemAttemptNumber: student.systemAttemptNumber || (student.aiPenaltyCycles || 0) + 1,
        labAttemptNumber: currentLabAttempt,
        ipAddress: student.ipAddress,
        deviceId: student.deviceId,
        userAgent: student.userAgent,
        status: "ACTIVE",
        auditDetails,
      });
    }
    return student;
  },

  // Telemetry & Access Logging (Entry / Exit / Open / Close)
  async recordAccessLog(entry: Omit<AccessLogEntry, "id" | "timestamp">): Promise<AccessLogEntry> {
    const log: AccessLogEntry = {
      id: "log_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
      timestamp: new Date().toISOString(),
      ...entry,
    };

    accessLogs.unshift(log);
    if (accessLogs.length > 500) {
      accessLogs.pop();
    }

    if (redis) {
      try {
        await redis.lpush("dtu:access_logs", JSON.stringify(log));
        await redis.ltrim("dtu:access_logs", 0, 499);
      } catch (e) {
        console.error("Redis recordAccessLog error:", e);
      }
    }

    return log;
  },

  async getAccessLogs(limit: number = 50): Promise<AccessLogEntry[]> {
    if (isRedisAvailable()) {
      try {
        const rawLogs = await redis!.lrange("dtu:access_logs", 0, Math.min(limit - 1, 99));
        if (rawLogs && rawLogs.length > 0) {
          recordRedisSuccess();
          return rawLogs.map((l: any) => (typeof l === "string" ? JSON.parse(l) : l));
        }
        recordRedisSuccess();
      } catch (e) {
        recordRedisFailure(e);
        console.error("Redis getAccessLogs error:", e);
      }
    }

    return accessLogs.slice(0, limit);
  },

  // AI Detection Audit Logging
  async recordAiDetection(entry: Omit<AiDetectionRecord, "id" | "timestamp">): Promise<AiDetectionRecord> {
    const record: AiDetectionRecord = {
      id: "ai_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
      timestamp: new Date().toISOString(),
      ...entry,
    };

    aiDetections.unshift(record);
    if (aiDetections.length > 500) {
      aiDetections.pop();
    }

    if (isRedisAvailable()) {
      try {
        await redis!.lpush("dtu:ai_detections", JSON.stringify(record));
        await redis!.ltrim("dtu:ai_detections", 0, 499);
        recordRedisSuccess();
      } catch (e) {
        recordRedisFailure(e);
        console.error("Redis recordAiDetection error:", e);
      }
    }

    return record;
  },

  async getAiDetections(limit: number = 50): Promise<AiDetectionRecord[]> {
    if (isRedisAvailable()) {
      try {
        const raw = await redis!.lrange("dtu:ai_detections", 0, Math.min(limit - 1, 99));
        if (raw && raw.length > 0) {
          recordRedisSuccess();
          return raw.map((l: any) => (typeof l === "string" ? JSON.parse(l) : l));
        }
        recordRedisSuccess();
      } catch (e) {
        recordRedisFailure(e);
        console.error("Redis getAiDetections error:", e);
      }
    }
    return aiDetections.slice(0, limit);
  },

  // Security & Error Detection Logging
  async recordErrorLog(entry: Omit<ErrorLogEntry, "id" | "timestamp">): Promise<ErrorLogEntry> {
    const log: ErrorLogEntry = {
      id: "err_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
      timestamp: new Date().toISOString(),
      ...entry,
    };

    errorLogs.unshift(log);
    if (errorLogs.length > 500) {
      errorLogs.pop();
    }

    if (isRedisAvailable()) {
      try {
        await redis!.lpush("dtu:error_logs", JSON.stringify(log));
        await redis!.ltrim("dtu:error_logs", 0, 499);
        recordRedisSuccess();
      } catch (e) {
        recordRedisFailure(e);
        console.error("Redis recordErrorLog error:", e);
      }
    }

    return log;
  },

  async getErrorLogs(limit: number = 50): Promise<ErrorLogEntry[]> {
    if (isRedisAvailable()) {
      try {
        const raw = await redis!.lrange("dtu:error_logs", 0, Math.min(limit - 1, 99));
        if (raw && raw.length > 0) {
          recordRedisSuccess();
          return raw.map((l: any) => (typeof l === "string" ? JSON.parse(l) : l));
        }
        recordRedisSuccess();
      } catch (e) {
        recordRedisFailure(e);
        console.error("Redis getErrorLogs error:", e);
      }
    }
    return errorLogs.slice(0, limit);
  },

  async resetStudentAttempts(rollNumber: string): Promise<StudentRecord> {
    const cleanRoll = rollNumber.trim().toUpperCase();
    const key = normalizeKey(cleanRoll);

    let existing = await this.getStudent(cleanRoll);
    if (!existing) {
      const official = ALLOWED_STUDENTS.find((s) => normalizeKey(s.rollNumber) === key);
      if (official) {
        existing = {
          rollNumber: official.rollNumber,
          studentName: official.studentName,
          deviceId: "unassigned",
          ipAddress: "unassigned",
          userAgent: "unassigned",
          startedAt: new Date().toISOString(),
          lastActive: new Date().toISOString(),
          photoBase64: "",
          allFacePhotos: [],
          allLab1Images: [],
          strikes: 0,
          isFlagged: false,
          ganScore: 0,
          ganAttempts: 0,
          ganAttempted: false,
          simulatedGanScore: 0,
          vaeScore: 0,
          vaeAttempts: 0,
          vaeAttempted: false,
          simulatedVaeScore: 0,
          lstmScore: 0,
          lstmAttempts: 0,
          lstmAttempted: false,
          simulatedLstmScore: 0,
          overallScore: 0,
          history: [],
          systemAttemptNumber: 1,
          cumulativePenaltyMarks: 0,
          flaggedLabs: [],
        };
      }
    }

    // Release device & IP lock bindings
    for (const [dev, r] of deviceToRollMap.entries()) {
      if (normalizeKey(r) === key) deviceToRollMap.delete(dev);
    }
    for (const [ip, data] of ipToRollMap.entries()) {
      if (normalizeKey(data.rollNumber) === key) ipToRollMap.delete(ip);
    }

    // Completely wipe all access logs, AI detections, and error logs for this candidate in memory
    if (globalStore.__dtu_accessLogs) {
      globalStore.__dtu_accessLogs = globalStore.__dtu_accessLogs.filter(
        (log) => normalizeKey(log.rollNumber || "") !== key
      );
    }
    if (globalStore.__dtu_aiDetections) {
      globalStore.__dtu_aiDetections = globalStore.__dtu_aiDetections.filter(
        (d) => normalizeKey(d.rollNumber || "") !== key
      );
    }
    if (globalStore.__dtu_errorLogs) {
      globalStore.__dtu_errorLogs = globalStore.__dtu_errorLogs.filter(
        (e) => normalizeKey(e.rollNumber || "") !== key
      );
    }

    if (redis) {
      try {
        await redis.del(`dtu:session:${cleanRoll}`);
        await redis.del(`dtu:session:${key}`);
        const ipKeys = (await redis.keys("dtu:ip:*")) || [];
        for (const k of ipKeys) {
          const val = await redis.get<any>(k);
          if (val && normalizeKey(val.rollNumber || val) === key) {
            await redis.del(k);
          }
        }
        const devKeys = (await redis.keys("dtu:device:*")) || [];
        for (const k of devKeys) {
          const val = await redis.get<any>(k);
          if (val && normalizeKey(val) === key) {
            await redis.del(k);
          }
        }

        // Purge candidate's AI detection logs from Redis
        const rawAi = await redis.lrange<any>("dtu:ai_detections", 0, -1);
        if (rawAi && rawAi.length > 0) {
          const filteredAi = rawAi.filter((item: any) => {
            try {
              const parsed = typeof item === "string" ? JSON.parse(item) : item;
              return normalizeKey(parsed.rollNumber || "") !== key;
            } catch {
              return true;
            }
          });
          await redis.del("dtu:ai_detections");
          for (let i = filteredAi.length - 1; i >= 0; i--) {
            await redis.lpush("dtu:ai_detections", typeof filteredAi[i] === "string" ? filteredAi[i] : JSON.stringify(filteredAi[i]));
          }
        }

        // Purge candidate's Error logs from Redis
        const rawErrors = await redis.lrange<any>("dtu:error_logs", 0, -1);
        if (rawErrors && rawErrors.length > 0) {
          const filteredErrors = rawErrors.filter((item: any) => {
            try {
              const parsed = typeof item === "string" ? JSON.parse(item) : item;
              return normalizeKey(parsed.rollNumber || "") !== key;
            } catch {
              return true;
            }
          });
          await redis.del("dtu:error_logs");
          for (let i = filteredErrors.length - 1; i >= 0; i--) {
            await redis.lpush("dtu:error_logs", typeof filteredErrors[i] === "string" ? filteredErrors[i] : JSON.stringify(filteredErrors[i]));
          }
        }

        // Purge candidate's Access logs from Redis
        const rawAccess = await redis.lrange<any>("dtu:access_logs", 0, -1);
        if (rawAccess && rawAccess.length > 0) {
          const filteredAccess = rawAccess.filter((item: any) => {
            try {
              const parsed = typeof item === "string" ? JSON.parse(item) : item;
              return normalizeKey(parsed.rollNumber || "") !== key;
            } catch {
              return true;
            }
          });
          await redis.del("dtu:access_logs");
          for (let i = filteredAccess.length - 1; i >= 0; i--) {
            await redis.lpush("dtu:access_logs", typeof filteredAccess[i] === "string" ? filteredAccess[i] : JSON.stringify(filteredAccess[i]));
          }
        }
      } catch (e) {
        console.error("Redis unlock and purge error for student:", cleanRoll, e);
      }
    }

    // Completely reset candidate's attempt records to initial pristine unattempted state
    const cleanStudent: StudentRecord = {
      rollNumber: existing ? existing.rollNumber : cleanRoll,
      studentName: existing ? existing.studentName : "Candidate",
      assignedPuzzleKey: existing?.assignedPuzzleKey,
      deviceId: "unassigned",
      ipAddress: "unassigned",
      userAgent: "unassigned",
      startedAt: new Date().toISOString(),
      lastActive: new Date().toISOString(),
      completedAt: undefined,
      timeTakenSeconds: undefined,
      photoBase64: "",
      allFacePhotos: [],
      lab1ImageBase64: undefined,
      generatedArtworkBase64: undefined,
      generatedArtworkPrompt: undefined,
      allLab1Images: [],
      ganScore: 0,
      ganAttempts: 0,
      ganAttempted: false,
      vaeScore: 0,
      vaeAttempts: 0,
      vaeAttempted: false,
      lstmScore: 0,
      lstmAttempts: 0,
      lstmAttempted: false,
      overallScore: 0,
      history: [],
      strikes: 0,
      isFlagged: false,
      flagReason: undefined,
      flaggedLabs: [],
      aiPenaltyCycles: 0,
      cumulativePenaltyMarks: 0,
      systemAttemptNumber: 1,
    };

    globalRecords.set(cleanRoll, cleanStudent);
    globalRecords.set(key, cleanStudent);

    if (redis) {
      try {
        await redis.set(`dtu:student:${key}`, cleanStudent);
        await redis.set(`dtu:student:${cleanRoll}`, cleanStudent);
        await redis.sadd("dtu:all_rolls", key);
        await redis.sadd("dtu:all_rolls", cleanRoll);
        await invalidateStudentsSummary();
      } catch (e) {
        console.error("Redis reset student save error:", e);
      }
    }

    return cleanStudent;
  },

  async deleteStudent(rollNumber: string): Promise<boolean> {
    const cleanRoll = rollNumber.trim().toUpperCase();
    const key = normalizeKey(cleanRoll);

    // If candidate is in the official roster, reset their attempts instead of deleting them!
    const isOfficial = ALLOWED_STUDENTS.some((s) => normalizeKey(s.rollNumber) === key);
    if (isOfficial) {
      await this.resetStudentAttempts(rollNumber);
      return true;
    }

    globalRecords.delete(cleanRoll);
    globalRecords.delete(key);
    for (const [dev, r] of deviceToRollMap.entries()) {
      if (normalizeKey(r) === key) deviceToRollMap.delete(dev);
    }
    for (const [ip, data] of ipToRollMap.entries()) {
      if (normalizeKey(data.rollNumber) === key) ipToRollMap.delete(ip);
    }
    if (redis) {
      try {
        await redis.del(`dtu:student:${cleanRoll}`);
        await redis.srem("dtu:all_rolls", cleanRoll);
        await redis.del(`dtu:session:${cleanRoll}`);
      } catch (e) {
        console.error("Redis deleteStudent error:", e);
      }
    }
    return true;
  },

  async clearLocksOnly(): Promise<void> {
    deviceToRollMap.clear();
    ipToRollMap.clear();
    scanFails.clear();
    ipLocks.clear();

    if (redis) {
      try {
        const ipKeys = (await redis.keys("dtu:ip:*")) || [];
        for (const k of ipKeys) {
          await redis.del(k);
        }
        const devKeys = (await redis.keys("dtu:device:*")) || [];
        for (const k of devKeys) {
          await redis.del(k);
        }
        const scanLockKeys = (await redis.keys("dtu:scanlock:*")) || [];
        for (const k of scanLockKeys) {
          await redis.del(k);
        }
        const scanFailKeys = (await redis.keys("dtu:scanfail:*")) || [];
        for (const k of scanFailKeys) {
          await redis.del(k);
        }
        const cooldownKeys = (await redis.keys("dtu:cooldown:*")) || [];
        for (const k of cooldownKeys) {
          await redis.del(k);
        }
      } catch (e) {
        console.error("Redis clearLocksOnly error:", e);
      }
    }
    await invalidateStudentsSummary();
  },

  async clearLogsOnly(): Promise<void> {
    accessLogs.length = 0;
    if (redis) {
      try {
        await redis.del("dtu:access_logs");
      } catch (e) {
        console.error("Redis clearLogsOnly error:", e);
      }
    }
    await invalidateStudentsSummary();
  },

  async seedRosterStudents(): Promise<StudentRecord[]> {
    const defaultStudents: StudentRecord[] = ALLOWED_STUDENTS.map((s) => ({
      rollNumber: s.rollNumber,
      studentName: s.studentName,
      deviceId: "unassigned",
      ipAddress: "unassigned",
      userAgent: "unassigned",
      startedAt: new Date().toISOString(),
      photoBase64: "",
      strikes: 0,
      isFlagged: false,
      ganScore: 0,
      ganAttempts: 0,
      ganAttempted: false,
      vaeScore: 0,
      vaeAttempts: 0,
      vaeAttempted: false,
      lstmScore: 0,
      lstmAttempts: 0,
      lstmAttempted: false,
      overallScore: 0,
      history: [],
    }));

    for (const st of defaultStudents) {
      const cleanRoll = st.rollNumber.trim().toUpperCase();
      globalRecords.set(cleanRoll, st);
      if (redis) {
        try {
          await redis.set(`dtu:student:${cleanRoll}`, st);
          await redis.sadd("dtu:all_rolls", cleanRoll);
        } catch (e) {
          console.error("Redis seed error for", cleanRoll, e);
        }
      }
    }

    await invalidateStudentsSummary();
    return defaultStudents;
  },

  async resetAllAttempts(): Promise<void> {
    await this.clearLocksOnly();
    await this.clearLogsOnly();

    // 1. Wipe in-memory caches and collections completely
    globalRecords.clear();
    aiDetections.length = 0;
    errorLogs.length = 0;
    accessLogs.length = 0;
    deviceToRollMap.clear();
    ipToRollMap.clear();
    rateLimits.clear();
    scanFails.clear();
    ipLocks.clear();

    // 2. Wipe ALL Redis keys for student records, sessions, locks, logs
    if (redis) {
      try {
        await redis.del("dtu:ai_detections");
        await redis.del("dtu:error_logs");
        await redis.del("dtu:access_logs");

        const sessionKeys = (await redis.keys("dtu:session:*")) || [];
        for (const sk of sessionKeys) {
          await redis.del(sk);
        }
        const ipKeys = (await redis.keys("dtu:ip:*")) || [];
        for (const ik of ipKeys) {
          await redis.del(ik);
        }
        const devKeys = (await redis.keys("dtu:device:*")) || [];
        for (const dk of devKeys) {
          await redis.del(dk);
        }
        const rateLimitKeys = (await redis.keys("dtu:ratelimit:*")) || [];
        for (const rk of rateLimitKeys) {
          await redis.del(rk);
        }

        // Delete ALL student records from Redis (both canonical and raw keys)
        const studentKeys = (await redis.keys("dtu:student:*")) || [];
        for (const sk of studentKeys) {
          await redis.del(sk);
        }
        await redis.del("dtu:all_rolls");
      } catch (e) {
        console.error("Redis resetAllAttempts deletion error:", e);
      }
    }

    // 3. Re-seed all 15 official roster students as completely clean unattempted records
    const nowIso = new Date().toISOString();
    for (const rosterStudent of ALLOWED_STUDENTS) {
      const cleanRoll = rosterStudent.rollNumber.trim().toUpperCase();
      const canonicalKey = normalizeKey(cleanRoll);

      const freshStudent: StudentRecord = {
        rollNumber: rosterStudent.rollNumber,
        studentName: rosterStudent.studentName,
        deviceId: "unassigned",
        ipAddress: "unassigned",
        userAgent: "unassigned",
        startedAt: nowIso,
        lastActive: nowIso,
        completedAt: undefined,
        timeTakenSeconds: undefined,
        photoBase64: "",
        allFacePhotos: [],
        allLab1Images: [],
        ganScore: 0,
        ganAttempts: 0,
        ganAttempted: false,
        vaeScore: 0,
        vaeAttempts: 0,
        vaeAttempted: false,
        lstmScore: 0,
        lstmAttempts: 0,
        lstmAttempted: false,
        overallScore: 0,
        history: [],
        strikes: 0,
        isFlagged: false,
        flagReason: undefined,
        flaggedLabs: [],
        aiPenaltyCycles: 0,
        cumulativePenaltyMarks: 0,
        systemAttemptNumber: 1,
      };

      globalRecords.set(cleanRoll, freshStudent);
      globalRecords.set(canonicalKey, freshStudent);

      if (redis) {
        try {
          await redis.set(`dtu:student:${canonicalKey}`, freshStudent);
          await redis.set(`dtu:student:${cleanRoll}`, freshStudent);
          await redis.sadd("dtu:all_rolls", canonicalKey);
          await redis.sadd("dtu:all_rolls", cleanRoll);
        } catch (e) {
          console.error("Redis re-seed error for", canonicalKey, e);
        }
      }
    }
    await invalidateStudentsSummary();
  },

  async checkRateLimit(
    ip: string,
    action: string,
    maxRequests: number,
    windowSeconds: number
  ): Promise<{ allowed: boolean; remaining: number }> {
    const cleanIp = ip ? ip.trim() : "127.0.0.1";
    const key = `dtu:ratelimit:${action}:${cleanIp}`;

    if (isRedisAvailable()) {
      try {
        const count = await redis!.incr(key);
        if (count === 1) {
          await redis!.expire(key, windowSeconds);
        }
        recordRedisSuccess();
        if (count > maxRequests) {
          return { allowed: false, remaining: 0 };
        }
        return { allowed: true, remaining: Math.max(0, maxRequests - count) };
      } catch (e) {
        recordRedisFailure(e);
        console.error("Redis rate limit error, falling back to memory:", e);
      }
    }

    const now = Date.now();
    const memKey = `${action}:${cleanIp}`;
    const entry = rateLimits.get(memKey);
    if (!entry || now > entry.resetAt) {
      rateLimits.set(memKey, { count: 1, resetAt: now + windowSeconds * 1000 });
      return { allowed: true, remaining: maxRequests - 1 };
    }

    entry.count++;
    if (entry.count > maxRequests) {
      return { allowed: false, remaining: 0 };
    }
    return { allowed: true, remaining: Math.max(0, maxRequests - entry.count) };
  },

  async isIpScannerLocked(ip: string): Promise<boolean> {
    const cleanIp = ip ? ip.trim() : "127.0.0.1";
    if (isRedisAvailable()) {
      try {
        const lock = await redis!.get(`dtu:scanlock:${cleanIp}`);
        recordRedisSuccess();
        if (lock) return true;
      } catch (e) {
        recordRedisFailure(e);
        console.error("Redis scanlock check error:", e);
      }
    }

    const lockTime = ipLocks.get(cleanIp);
    if (lockTime && Date.now() < lockTime) {
      return true;
    }
    return false;
  },

  async recordScanFailure(ip: string): Promise<{ locked: boolean; failCount: number }> {
    const cleanIp = ip ? ip.trim() : "127.0.0.1";
    const failKey = `dtu:scanfail:${cleanIp}`;
    const lockKey = `dtu:scanlock:${cleanIp}`;
    const LOCK_DURATION_SECS = 900; // 15 minutes lockout

    if (redis) {
      try {
        const fails = await redis.incr(failKey);
        if (fails === 1) {
          await redis.expire(failKey, LOCK_DURATION_SECS);
        }
        if (fails >= 3) {
          await redis.set(lockKey, "LOCKED_SCANNER_BOT", { ex: LOCK_DURATION_SECS });
          return { locked: true, failCount: fails };
        }
        return { locked: false, failCount: fails };
      } catch (e) {
        console.error("Redis scan failure record error:", e);
      }
    }

    const now = Date.now();
    const entry = scanFails.get(cleanIp);
    let count = 1;
    if (!entry || now > entry.resetAt) {
      scanFails.set(cleanIp, { count: 1, resetAt: now + LOCK_DURATION_SECS * 1000 });
    } else {
      entry.count++;
      count = entry.count;
    }

    if (count >= 3) {
      ipLocks.set(cleanIp, now + LOCK_DURATION_SECS * 1000);
      return { locked: true, failCount: count };
    }

    return { locked: false, failCount: count };
  },

  async manuallyLockIp(ip: string, durationSeconds = 900): Promise<void> {
    const cleanIp = ip ? ip.trim() : "127.0.0.1";
    if (redis) {
      try {
        await redis.set(`dtu:scanlock:${cleanIp}`, "MANUAL_LOCK", { ex: durationSeconds });
      } catch (e) {}
    }
    ipLocks.set(cleanIp, Date.now() + durationSeconds * 1000);
  },

  async clearAll(): Promise<void> {
    globalRecords.clear();
    deviceToRollMap.clear();
    ipToRollMap.clear();
    accessLogs.length = 0;

    if (redis) {
      try {
        const allDtuKeys = (await redis.keys("dtu:*")) || [];
        for (const k of allDtuKeys) {
          await redis.del(k);
        }
      } catch (e) {
        console.error("Redis clearAll error:", e);
      }
    }
    await invalidateStudentsSummary();
  },

  sanitizeStudentForClient<T extends StudentRecord | undefined | null>(student: T, isAdmin: boolean = false): T {
    if (!student) {
      return student;
    }
    if (isAdmin) {
      return student;
    }

    const allLabsAttempted = Boolean(
      student.ganAttempted && student.vaeAttempted && student.lstmAttempted
    );
    const isAiRevealed = Boolean(allLabsAttempted && student.isFlagged);

    const curSys = student.systemAttemptNumber || 1;
    const sysHistory = (student.history || []).filter(
      (h: any) => (h.details?.systemAttemptNumber ?? 1) === curSys
    );

    // Lab 1 (GAN):
    let clientGanScore = student.ganScore;
    if (student.ganAttempted) {
      if (isAiRevealed) {
        clientGanScore = 0;
      } else {
        const isLab1Ai = sysHistory.some(
          (h: any) =>
            h.component === "gan" &&
            (h.details?.isAiCanaryTriggered || h.details?.isAiDetected)
        );
        clientGanScore = student.simulatedGanScore ?? (isLab1Ai ? 100 : student.ganScore);
        if (isLab1Ai) clientGanScore = Math.max(clientGanScore, 100);
      }
    }

    // Lab 2 (VAE):
    let clientVaeScore = student.vaeScore;
    if (student.vaeAttempted) {
      if (isAiRevealed) {
        clientVaeScore = 0;
      } else {
        const isLab2Ai = sysHistory.some(
          (h: any) =>
            h.component === "vae" &&
            (h.details?.trapType ||
              h.details?.matchedHoneypot ||
              h.details?.isAiDetected ||
              h.details?.isAiCanaryTriggered)
        );
        clientVaeScore = student.simulatedVaeScore ?? (isLab2Ai ? 100 : student.vaeScore);
        if (isLab2Ai) clientVaeScore = Math.max(clientVaeScore, 100);
      }
    }

    // Lab 3 (LSTM):
    let clientLstmScore = student.lstmScore;
    if (student.lstmAttempted) {
      if (isAiRevealed) {
        clientLstmScore = 0;
      } else {
        const isLab3Ai = sysHistory.some(
          (h: any) =>
            h.component === "lstm" &&
            (h.details?.isAiDetected || h.details?.isAiCanaryTriggered)
        );
        clientLstmScore = student.simulatedLstmScore ?? (isLab3Ai ? 100 : student.lstmScore);
        if (isLab3Ai) clientLstmScore = Math.max(clientLstmScore, 100);
      }
    }

    let calculatedOverall: number;
    const priorPenalty = (student.aiPenaltyCycles || 0) * 5;

    if (isAiRevealed) {
      const activePenalty = ((student.aiPenaltyCycles || 0) + 1) * 5;
      calculatedOverall = -activePenalty;
    } else if (!allLabsAttempted) {
      calculatedOverall = -priorPenalty;
    } else {
      const rawAverage = Math.round((clientGanScore + clientVaeScore + clientLstmScore) / 3);
      calculatedOverall = rawAverage - priorPenalty;
    }

    return {
      ...student,
      ganScore: clientGanScore,
      vaeScore: clientVaeScore,
      lstmScore: clientLstmScore,
      overallScore: calculatedOverall,
      isFlagged: isAiRevealed,
      flagReason: isAiRevealed ? student.flagReason : undefined,
      flaggedLabs: isAiRevealed ? (student.flaggedLabs || []) : [],
      history: (student.history || []).map((h: any) => {
        const isAiAttempt =
          (h.details?.systemAttemptNumber ?? 1) === curSys &&
          (h.details?.isAiCanaryTriggered ||
            h.details?.isAiDetected ||
            h.details?.trapType ||
            h.details?.matchedHoneypot);
        return {
          ...h,
          placedCoord: undefined,
          rawSpatialScore: undefined,
          targetName: undefined,
          score: isAiAttempt && !isAiRevealed ? (h.details?.simulatedUserScore || 100) : h.score,
        };
      }),
    };
  },
};
