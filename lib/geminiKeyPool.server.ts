/**
 * lib/geminiKeyPool.server.ts
 *
 * Enterprise-Grade Gemini API Multi-Key Pool & Adaptive Load Balancer.
 *
 * Capabilities:
 * 1. POOL SIZE: Manages 8+ dedicated Gemini API keys simultaneously.
 * 2. DISTRIBUTED ROUND-ROBIN: Balances 15 concurrent students evenly across keys.
 *    Instead of all 15 students hammering Key 1, requests are distributed so each key
 *    handles only 1-2 concurrent tasks (well below Gemini's 15 RPM free-tier threshold).
 * 3. TRANSPARENT WATERFALL FAILOVER: If Key X hits 429 (Rate Limit) or 403 (Quota),
 *    the server immediately cascades to Key Y, Key Z, etc. in the same request.
 *    The student NEVER needs to resubmit their image or retake their webcam photo!
 * 4. CIRCUIT-BREAKER COOLDOWN: Temporarily demotes exhausted keys for 60 seconds so
 *    subsequent requests skip them instantly without waiting for 429 timeouts.
 * 5. VERCEL COMPATIBILITY: Reads from Vercel env vars (GEMINI_API_KEYS, GEMINI_API_KEY_1..8)
 *    and seamlessly falls back to the embedded 8-key institutional pool.
 */

// 8 Dedicated Institutional Gemini API Keys
export const STATIC_GEMINI_KEYS: string[] = [
  "AQ.Ab8RN6Kn3yG5ZEsyz9TKxq3C1NlMbc4KSF6IiUiIzAByjiamJw", // Key 1
  "AQ.Ab8RN6IdyTlaoYa-DGKKU7PvlIoszdF6S0O0aenH02ds6mjpgQ", // Key 2
  "AQ.Ab8RN6KcuMzuPZdU11RDKzwlJHVJ9e5_8HJzKXqfYhnoJ9Ariw", // Key 3
  "AQ.Ab8RN6KSHfH4kUTEWA9_jFJloe2NXkO16HXNcd1EMWO0trn6Mw", // Key 4
  "AQ.Ab8RN6LKoLbDQ1WKhuGvZiQd800SWDZwf2ZNOFkSw-oxetg07A", // Key 5
  "AQ.Ab8RN6Kwqz8ZMkZMJbvTl_8AYCE-VgoeKVPz8nr5_I9fBbcztQ", // Key 6
  "AQ.Ab8RN6I-lKscJsZ_uCQlnmTURD9jhgHwjoSky0PejIFzDtaS1w", // Key 7
  "AQ.Ab8RN6LqZy0V6udeP-vDYz6RGuPBpqUY-_qxhGA1ycKuOrUrQA", // Key 8
];

// In-memory key circuit-breaker map: key -> cooldown expiration timestamp (ms)
const keyCooldowns = new Map<string, number>();

// Global round-robin pointer
let globalRequestCounter = 0;

/**
 * Gathers and deduplicates all Gemini API keys from environment variables and static pool.
 */
export function getAllConfiguredGeminiKeys(): string[] {
  const keys: string[] = [];

  // 1. Check comma-separated GEMINI_API_KEYS (Standard Vercel multi-key format)
  if (process.env.GEMINI_API_KEYS) {
    const split = process.env.GEMINI_API_KEYS.split(/[,;\n\s]+/).filter(Boolean);
    keys.push(...split);
  }

  // 2. Check numbered env vars (GEMINI_API_KEY_1 through GEMINI_API_KEY_10)
  for (let i = 1; i <= 10; i++) {
    const val = process.env[`GEMINI_API_KEY_${i}`];
    if (val && typeof val === "string" && val.trim().length > 0) {
      keys.push(val.trim());
    }
  }

  // 3. Check legacy single-key env vars
  const legacyVars = [
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_GEMINI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.GEMINI_KEY,
    process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  ];
  for (const v of legacyVars) {
    if (v && typeof v === "string" && v.trim().length > 0) {
      keys.push(v.trim());
    }
  }

  // 4. Append institutional static fallback keys
  keys.push(...STATIC_GEMINI_KEYS);

  // Clean, trim quotes, and deduplicate
  const cleanList = keys
    .map((k) => k.trim().replace(/^["']|["']$/g, "").trim())
    .filter((k) => k.length >= 20);

  return Array.from(new Set(cleanList));
}

/**
 * Returns an ordered list of keys for the current request.
 * - Distributes load using Round-Robin + optional student seed.
 * - Prioritizes healthy keys; pushes temporarily cooled-down keys (429/403) to the end.
 */
export function getRotatedGeminiKeys(studentSeed?: string): string[] {
  const allKeys = getAllConfiguredGeminiKeys();
  if (allKeys.length === 0) return [];

  const now = Date.now();

  // Partition keys into Healthy vs. In-Cooldown
  const healthy: string[] = [];
  const inCooldown: string[] = [];

  for (const key of allKeys) {
    const cooldownExpires = keyCooldowns.get(key) || 0;
    if (now >= cooldownExpires) {
      healthy.push(key);
      keyCooldowns.delete(key);
    } else {
      inCooldown.push(key);
    }
  }

  // If all keys are marked in cooldown, reset cooldowns to avoid total blockage
  const activePool = healthy.length > 0 ? healthy : allKeys;
  const secondaryPool = healthy.length > 0 ? inCooldown : [];

  // Compute starting offset using atomic counter + student seed hash + random jitter fallback
  let seedHash = 0;
  if (studentSeed && typeof studentSeed === "string" && studentSeed.trim().length > 0) {
    const cleanSeed = studentSeed.trim().toLowerCase();
    for (let i = 0; i < cleanSeed.length; i++) {
      seedHash = (seedHash << 5) - seedHash + cleanSeed.charCodeAt(i);
      seedHash |= 0;
    }
  } else {
    // High-entropy random fallback across keys so serverless cold starts never all hit Key 0
    seedHash = Math.floor(Math.random() * activePool.length);
  }

  const offset = Math.abs(globalRequestCounter++ + seedHash) % activePool.length;

  // Rotate active pool starting from calculated offset
  const rotatedActive = [
    ...activePool.slice(offset),
    ...activePool.slice(0, offset),
  ];

  // Return healthy rotated keys first, followed by cooldown keys as emergency fallback
  return [...rotatedActive, ...secondaryPool];
}

/**
 * Records a key rate-limit (429) or quota exhaustion (403).
 * Demotes the key for the specified duration (default: 60 seconds).
 */
export function recordKeyFailure(key: string, statusCode: number, durationMs: number = 60000): void {
  if (statusCode === 429 || statusCode === 403 || statusCode === 503) {
    keyCooldowns.set(key, Date.now() + durationMs);
    console.warn(`[GeminiKeyPool] Key ${key.slice(0, 10)}... demoted to cooldown for ${Math.round(durationMs / 1000)}s due to HTTP ${statusCode}.`);
  }
}

/**
 * Reports success for a key, clearing any residual cooldown record.
 */
export function recordKeySuccess(key: string): void {
  if (keyCooldowns.has(key)) {
    keyCooldowns.delete(key);
  }
}

export interface GeminiExecutionOptions {
  studentSeed?: string;
  models: string[];
  contents: any[];
  generationConfig?: any;
  signal?: AbortSignal;
}

export interface GeminiExecutionResult {
  ok: boolean;
  status: number;
  data?: any;
  errorText?: string;
  usedKeyPrefix: string;
  usedModel: string;
}

/**
 * High-Level Multi-Key / Multi-Model Execution Wrapper.
 *
 * Executes the Gemini call by iterating through the rotated keys and model fallbacks.
 * Seamlessly handles failover across keys without requiring client re-submission.
 */
export async function executeGeminiWithKeyRotation(
  options: GeminiExecutionOptions
): Promise<GeminiExecutionResult> {
  const candidateKeys = getRotatedGeminiKeys(options.studentSeed);
  if (candidateKeys.length === 0) {
    return {
      ok: false,
      status: 503,
      errorText: "No Gemini API keys are configured on the server.",
      usedKeyPrefix: "NONE",
      usedModel: "NONE",
    };
  }

  let lastStatus = 500;
  let lastErrorText = "All Gemini keys in pool were exhausted without success.";
  let lastModelTried = options.models[0] || "unknown";

  // Waterfall through rotated keys
  for (const key of candidateKeys) {
    if (options.signal?.aborted) break;

    // Try candidate models in order of priority for this key
    for (const model of options.models) {
      if (options.signal?.aborted) break;
      lastModelTried = model;

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: options.signal,
            body: JSON.stringify({
              contents: options.contents,
              generationConfig: options.generationConfig || {
                responseMimeType: "application/json",
              },
            }),
          }
        );

        if (res.ok) {
          const json = await res.json();
          recordKeySuccess(key);
          return {
            ok: true,
            status: 200,
            data: json,
            usedKeyPrefix: key.slice(0, 12),
            usedModel: model,
          };
        }

        lastStatus = res.status;
        const errText = await res.text().catch(() => "");
        lastErrorText = `Model [${model}] HTTP ${res.status}: ${errText.slice(0, 150)}`;

        if (res.status === 429 || res.status === 403) {
          // Rate limit or quota hit on this key: mark in cooldown and cascade to next key!
          recordKeyFailure(key, res.status, 60000);
          break; // Stop trying other models on this exhausted key; advance to next key immediately!
        }
      } catch (err: any) {
        if (err.name === "AbortError") throw err;
        lastErrorText = `Fetch error on key ${key.slice(0, 10)}...: ${err?.message || err}`;
        console.warn(`[GeminiKeyPool] Error:`, lastErrorText);
      }
    }
  }

  return {
    ok: false,
    status: lastStatus,
    errorText: lastErrorText,
    usedKeyPrefix: "EXHAUSTED",
    usedModel: lastModelTried,
  };
}
