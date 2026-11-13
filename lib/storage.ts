import { Redis } from "@upstash/redis";
import { isTestRoll, ALLOWED_STUDENTS } from "@/lib/studentRoster";

export interface AttemptRecord {
  component: "gan" | "vae" | "lstm";
  score: number;
  timestamp: string;
  details?: any;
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
  deviceId: string;
  ipAddress: string;
  userAgent: string;
  startedAt: string;
  completedAt?: string;
  timeTakenSeconds?: number;
  photoBase64?: string; // Captured webcam verification snapshot
  lab1ImageBase64?: string; // Submitted Lab 1 GAN artwork image
  strikes: number;
  isFlagged: boolean;
  flagReason?: string;
  flaggedLabs?: string[]; // e.g. ["Lab 1: GAN Image Synthesis", "Lab 2: VAE Latent Exploration"]
  aiPenaltyCycles?: number; // Total number of invalidated AI attempt cycles (5 marks deduction per cycle)

  // 3 Core Component Best Scores & Attempt Counts
  ganScore: number;
  ganAttempts: number;
  ganAttempted: boolean;

  vaeScore: number;
  vaeAttempts: number;
  vaeAttempted: boolean;

  lstmScore: number;
  lstmAttempts: number;
  lstmAttempted: boolean;

  overallScore: number; // Average of attempted best scores
  history: AttemptRecord[];
}

// Global in-memory storage fallback for local dev / non-Redis environments
const globalStore = globalThis as unknown as {
  __dtu_globalRecords?: Map<string, StudentRecord>;
  __dtu_deviceMap?: Map<string, string>;
  __dtu_ipMap?: Map<string, { rollNumber: string; deviceId: string }>;
  __dtu_accessLogs?: AccessLogEntry[];
  __dtu_rateLimits?: Map<string, { count: number; resetAt: number }>;
  __dtu_scanFails?: Map<string, { count: number; resetAt: number }>;
  __dtu_ipLocks?: Map<string, number>;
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
const rateLimits = globalStore.__dtu_rateLimits;
const scanFails = globalStore.__dtu_scanFails;
const ipLocks = globalStore.__dtu_ipLocks;

function normalizeKey(roll: string): string {
  return roll ? roll.trim().toUpperCase().replace(/[\/\-\s]/g, "") : "";
}

// Upstash Redis / Vercel KV connection (auto-detected across all prefixes on Vercel)
function resolveRedisCredentials(): { url: string; token: string } | null {
  const potentialUrls = [
    process.env.STORAGE_KV_REST_API_URL,
    process.env.STORAGE_UPSTASH_REDIS_REST_URL,
    process.env.STORAGE_REDIS_REST_URL,
    process.env.STORAGE_REST_API_URL,
    process.env.KV_REST_API_URL,
    process.env.UPSTASH_REDIS_REST_URL,
    process.env.UPSTASH_REDIS_REST_API_URL,
    process.env.STORAGE_URL,
    process.env.REDIS_URL,
  ];

  const potentialTokens = [
    process.env.STORAGE_KV_REST_API_TOKEN,
    process.env.STORAGE_UPSTASH_REDIS_REST_TOKEN,
    process.env.STORAGE_REDIS_REST_TOKEN,
    process.env.STORAGE_REST_API_TOKEN,
    process.env.KV_REST_API_TOKEN,
    process.env.UPSTASH_REDIS_REST_TOKEN,
    process.env.UPSTASH_REDIS_REST_API_TOKEN,
    process.env.STORAGE_TOKEN,
    process.env.REDIS_TOKEN,
  ];

  let url = potentialUrls.find((u) => u && typeof u === "string" && u.startsWith("http"));
  let token = potentialTokens.find((t) => t && typeof t === "string" && t.length > 10);

  // Dynamic discovery across all process.env keys (covers custom Vercel integration prefixes)
  if (!url || !token) {
    for (const [key, val] of Object.entries(process.env)) {
      if (!url && typeof val === "string" && val.startsWith("https://") && (key.includes("REDIS") || key.includes("KV") || key.includes("STORAGE") || key.includes("UPSTASH"))) {
        url = val;
      }
      if (!token && typeof val === "string" && val.length > 20 && (key.includes("TOKEN") || key.includes("KEY")) && (key.includes("REDIS") || key.includes("KV") || key.includes("STORAGE") || key.includes("UPSTASH"))) {
        token = val;
      }
    }
  }

  if (url && token) {
    return { url, token };
  }
  return null;
}

const redisConfig = resolveRedisCredentials();
const redis = redisConfig
  ? new Redis({ url: redisConfig.url, token: redisConfig.token })
  : null;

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
  return student;
}

export const Storage = {
  getRedisInfo(): { connected: boolean; urlHost?: string | null } {
    return {
      connected: !!redis,
      urlHost: redisConfig?.url ? new URL(redisConfig.url).hostname : null,
    };
  },
  async getStudent(rollNumber: string): Promise<StudentRecord | undefined> {
    if (!rollNumber) return undefined;
    const clean = rollNumber.trim().toUpperCase();
    const normalized = normalizeKey(clean);

    if (redis) {
      try {
        const student = await redis.get<StudentRecord>(`dtu:student:${clean}`);
        if (student) return sanitizeRecord(student);

        // Try normalized lookup across rolls
        const allRolls = (await redis.smembers("dtu:all_rolls")) || [];
        for (const r of allRolls) {
          if (normalizeKey(r as string) === normalized) {
            const found = await redis.get<StudentRecord>(`dtu:student:${r}`);
            return sanitizeRecord(found || undefined);
          }
        }
      } catch (e) {
        console.error("Redis getStudent error, falling back to memory:", e);
      }
    }

    if (globalRecords.has(clean)) return sanitizeRecord(globalRecords.get(clean));
    for (const [key, val] of globalRecords.entries()) {
      if (normalizeKey(key) === normalized) return sanitizeRecord(val);
    }
    return undefined;
  },

  async getAllStudents(): Promise<StudentRecord[]> {
    if (redis) {
      try {
        let allRolls = (await redis.smembers("dtu:all_rolls")) || [];
        if (allRolls.length === 0) {
          try {
            const keys = await redis.keys("dtu:student:*");
            for (const k of keys) {
              const r = k.replace("dtu:student:", "");
              allRolls.push(r);
              await redis.sadd("dtu:all_rolls", r);
            }
          } catch (e) {
            // Ignore scan failure
          }
        }

        if (allRolls.length > 0) {
          const records: StudentRecord[] = [];
          for (const roll of allRolls) {
            const st = await redis.get<StudentRecord>(`dtu:student:${roll}`);
            if (st) {
              const clean = sanitizeRecord(st);
              if (clean) records.push(clean);
            }
          }
          if (records.length > 0) {
            return records.sort(
              (a, b) => (b.overallScore || 0) - (a.overallScore || 0)
            );
          }
        }
      } catch (e) {
        console.error("Redis getAllStudents error, falling back to memory:", e);
      }
    }

    return Array.from(globalRecords.values())
      .map((r) => sanitizeRecord(r)!)
      .sort((a, b) => (b.overallScore || 0) - (a.overallScore || 0));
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
    reasonType?: "SAME_DEVICE" | "SAME_IP_ANOTHER_DEVICE";
    assignedTo?: string;
  }> {
    const cleanRoll = rollNumber.trim().toUpperCase();
    const cleanIp = ipAddress ? ipAddress.trim() : "";

    // 0. Dedicated Testing Accounts Bypass Device Locking for rapid testing/evaluation
    if (isTestRoll(cleanRoll)) {
      return { locked: false };
    }

    // 1. Device Hardware Check (Same Laptop / Browser session)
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
    deviceId: string;
    ipAddress: string;
    userAgent: string;
    photoBase64?: string;
    startedAt?: string;
  }): Promise<StudentRecord> {
    const cleanRoll = record.rollNumber.trim().toUpperCase();

    let existing = await Storage.getStudent(cleanRoll);
    if (existing) {
      if (record.photoBase64 && !existing.photoBase64) {
        existing.photoBase64 = record.photoBase64;
      }
      existing.deviceId = record.deviceId;
      existing.ipAddress = record.ipAddress;
      existing.userAgent = record.userAgent;

      // Always bind device and IP mapping for existing students
      deviceToRollMap.set(record.deviceId, cleanRoll);
      if (record.ipAddress && record.ipAddress !== "unknown") {
        ipToRollMap.set(record.ipAddress, {
          rollNumber: cleanRoll,
          deviceId: record.deviceId,
        });
      }

      if (redis) {
        try {
          await redis.set(`dtu:student:${cleanRoll}`, existing);
          await redis.set(`dtu:device:${record.deviceId}`, cleanRoll);
          if (record.ipAddress && record.ipAddress !== "unknown") {
            await redis.set(`dtu:ip:${record.ipAddress}`, {
              rollNumber: cleanRoll,
              deviceId: record.deviceId,
            });
          }
          await redis.sadd("dtu:all_rolls", cleanRoll);
        } catch (e) {
          console.error("Redis session update error:", e);
        }
      }

      globalRecords.set(cleanRoll, existing);
      return existing;
    }

    const newRecord: StudentRecord = {
      rollNumber: cleanRoll,
      studentName: record.studentName.trim(),
      deviceId: record.deviceId,
      ipAddress: record.ipAddress,
      userAgent: record.userAgent,
      startedAt: record.startedAt || new Date().toISOString(),
      photoBase64: record.photoBase64,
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
        await redis.set(`dtu:student:${cleanRoll}`, newRecord);
        await redis.set(`dtu:device:${record.deviceId}`, cleanRoll);
        if (record.ipAddress && record.ipAddress !== "unknown") {
          await redis.set(`dtu:ip:${record.ipAddress}`, {
            rollNumber: cleanRoll,
            deviceId: record.deviceId,
          });
        }
        await redis.sadd("dtu:all_rolls", cleanRoll);
      } catch (e) {
        console.error("Redis registerSession error:", e);
      }
    }

    globalRecords.set(cleanRoll, newRecord);
    deviceToRollMap.set(record.deviceId, cleanRoll);
    if (record.ipAddress && record.ipAddress !== "unknown") {
      ipToRollMap.set(record.ipAddress, {
        rollNumber: cleanRoll,
        deviceId: record.deviceId,
      });
    }
    return newRecord;
  },

  async updatePhoto(rollNumber: string, photoBase64: string): Promise<StudentRecord | undefined> {
    const student = await Storage.getStudent(rollNumber);
    if (student) {
      student.photoBase64 = photoBase64;
      const clean = student.rollNumber;
      if (redis) {
        try {
          await redis.set(`dtu:student:${clean}`, student);
        } catch (e) {
          console.error("Redis updatePhoto error:", e);
        }
      }
      globalRecords.set(clean, student);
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

    const attempt: AttemptRecord = {
      component,
      score,
      timestamp: new Date().toISOString(),
      details,
    };
    student.history.push(attempt);

    if (component === "gan") {
      student.ganAttempts += 1;
      student.ganAttempted = true;
      if (score > student.ganScore) {
        student.ganScore = score;
      }
      if (details?.submittedImageBase64) {
        student.lab1ImageBase64 = details.submittedImageBase64;
      }
    } else if (component === "vae") {
      student.vaeAttempts += 1;
      student.vaeAttempted = true;
      if (score > student.vaeScore) student.vaeScore = score;
    } else if (component === "lstm") {
      student.lstmAttempts += 1;
      student.lstmAttempted = true;
      if (score > student.lstmScore) student.lstmScore = score;
    }

    // Recompute overall composite score across the 3 labs, deducting 5 marks per invalidated AI attempt cycle
    const attemptedScores = [];
    if (student.ganAttempted) attemptedScores.push(student.ganScore);
    if (student.vaeAttempted) attemptedScores.push(student.vaeScore);
    if (student.lstmAttempted) attemptedScores.push(student.lstmScore);

    const allAttempted = student.ganAttempted && student.vaeAttempted && student.lstmAttempted;
    const rawAverage = attemptedScores.length > 0
      ? Math.round(attemptedScores.reduce((a, b) => a + b, 0) / (allAttempted ? 3 : attemptedScores.length))
      : 0;

    const penaltyCycles = (student.aiPenaltyCycles || 0) + (student.isFlagged ? 1 : 0);
    const penalty = penaltyCycles * 5;
    // Allow negative overallScore so penalty is strictly deducted (e.g. 0 - 5 = -5)
    student.overallScore = rawAverage - penalty;

    if (redis) {
      try {
        await redis.set(`dtu:student:${cleanRoll}`, student);
        await redis.sadd("dtu:all_rolls", cleanRoll);
      } catch (e) {
        console.error("Redis recordAttempt error:", e);
      }
    }

    globalRecords.set(cleanRoll, student);
    return student;
  },

  async resetStudentSessionForRetry(rollNumber: string): Promise<StudentRecord | undefined> {
    const cleanRoll = rollNumber.trim().toUpperCase();
    const student = await Storage.getStudent(cleanRoll);
    if (!student) return undefined;

    // If AI was detected during this completed cycle, record 1 AI attempt cycle penalty
    if (student.isFlagged) {
      student.aiPenaltyCycles = (student.aiPenaltyCycles || 0) + 1;
      student.isFlagged = false;
      student.flagReason = undefined;
      // Note: student.flaggedLabs is preserved so students and instructors can always see which areas triggered violations!
    }

    // Reset module scores for fresh manual retry
    student.ganScore = 0;
    student.ganAttempted = false;
    student.vaeScore = 0;
    student.vaeAttempted = false;
    student.lstmScore = 0;
    student.lstmAttempted = false;

    // When reset, the score remains -5 (or -5 * cycles) as the initial composite score
    const penalty = (student.aiPenaltyCycles || 0) * 5;
    student.overallScore = -penalty;

    if (redis) {
      try {
        await redis.set(`dtu:student:${cleanRoll}`, student);
      } catch (e) {
        console.error("Redis resetStudentSessionForRetry error:", e);
      }
    }
    globalRecords.set(cleanRoll, student);
    return student;
  },

  async flagStudent(rollNumber: string, reason: string, labName?: string): Promise<StudentRecord | undefined> {
    const student = await Storage.getStudent(rollNumber);
    if (student) {
      student.isFlagged = true;
      student.flagReason = reason;

      const lab = labName || (
        reason.includes("GAN") ? "Lab 1: GAN Image Synthesis" :
        reason.includes("VAE") || reason.includes("HONEYPOT") || reason.includes("coordinate") ? "Lab 2: VAE Latent Exploration" :
        reason.includes("LSTM") ? "Lab 3: LSTM Recurrent Gate" :
        "General Examination Proctoring"
      );

      if (!student.flaggedLabs) student.flaggedLabs = [];
      if (!student.flaggedLabs.includes(lab)) {
        student.flaggedLabs.push(lab);
      }

      // Re-evaluate overallScore to immediately subtract 5 marks penalty
      const attemptedScores = [];
      if (student.ganAttempted) attemptedScores.push(student.ganScore);
      if (student.vaeAttempted) attemptedScores.push(student.vaeScore);
      if (student.lstmAttempted) attemptedScores.push(student.lstmScore);
      const allAttempted = student.ganAttempted && student.vaeAttempted && student.lstmAttempted;
      const rawAverage = attemptedScores.length > 0
        ? Math.round(attemptedScores.reduce((a, b) => a + b, 0) / (allAttempted ? 3 : attemptedScores.length))
        : 0;
      const penalty = ((student.aiPenaltyCycles || 0) + 1) * 5;
      student.overallScore = rawAverage - penalty;

      const clean = student.rollNumber;
      if (redis) {
        try {
          await redis.set(`dtu:student:${clean}`, student);
        } catch (e) {
          console.error("Redis flagStudent error:", e);
        }
      }
      globalRecords.set(clean, student);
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

  async getAccessLogs(): Promise<AccessLogEntry[]> {
    if (redis) {
      try {
        const rawLogs = await redis.lrange("dtu:access_logs", 0, 249);
        if (rawLogs && rawLogs.length > 0) {
          return rawLogs.map((l: any) => (typeof l === "string" ? JSON.parse(l) : l));
        }
      } catch (e) {
        console.error("Redis getAccessLogs error:", e);
      }
    }

    return accessLogs;
  },

  async deleteStudent(rollNumber: string): Promise<boolean> {
    const cleanRoll = rollNumber.trim().toUpperCase();
    const key = normalizeKey(cleanRoll);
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

    return defaultStudents;
  },

  async resetAllAttempts(): Promise<void> {
    await this.clearLocksOnly();
    await this.clearLogsOnly();

    const allRolls = (redis ? await redis.smembers("dtu:all_rolls") : []) || [];
    if (allRolls.length === 0 && globalRecords.size === 0) {
      await this.seedRosterStudents();
      return;
    }

    const students = await this.getAllStudents();
    for (const st of students) {
      st.deviceId = "unassigned";
      st.ipAddress = "unassigned";
      st.userAgent = "unassigned";
      st.photoBase64 = "";
      st.ganScore = 0;
      st.ganAttempts = 0;
      st.ganAttempted = false;
      st.vaeScore = 0;
      st.vaeAttempts = 0;
      st.vaeAttempted = false;
      st.lstmScore = 0;
      st.lstmAttempts = 0;
      st.lstmAttempted = false;
      st.overallScore = 0;
      st.history = [];
      st.strikes = 0;
      st.isFlagged = false;
      st.flagReason = undefined;

      const cleanRoll = st.rollNumber.trim().toUpperCase();
      globalRecords.set(cleanRoll, st);
      if (redis) {
        try {
          await redis.set(`dtu:student:${cleanRoll}`, st);
        } catch (e) {}
      }
    }
  },

  async checkRateLimit(
    ip: string,
    action: string,
    maxRequests: number,
    windowSeconds: number
  ): Promise<{ allowed: boolean; remaining: number }> {
    const cleanIp = ip ? ip.trim() : "127.0.0.1";
    const key = `dtu:ratelimit:${action}:${cleanIp}`;

    if (redis) {
      try {
        const count = await redis.incr(key);
        if (count === 1) {
          await redis.expire(key, windowSeconds);
        }
        if (count > maxRequests) {
          return { allowed: false, remaining: 0 };
        }
        return { allowed: true, remaining: Math.max(0, maxRequests - count) };
      } catch (e) {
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
    if (redis) {
      try {
        const lock = await redis.get(`dtu:scanlock:${cleanIp}`);
        if (lock) return true;
      } catch (e) {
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
  },
};
