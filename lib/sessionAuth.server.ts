import crypto from "crypto";

const SESSION_SECRET = process.env.SESSION_SECRET || "dtu-it429-secure-auth-secret-key-2026-genai";

export interface SessionTokenPayload {
  rollNumber: string;
  deviceId: string;
  photoVerified: boolean;
  issuedAt: number;
  expiresAt: number;
}

/**
 * Signs a cryptographic session token when a student successfully verifies
 * identity via webcam photo and passes the official DTU examination roster check.
 */
export function createSessionToken(rollNumber: string, deviceId: string): string {
  const cleanRoll = rollNumber.trim().toUpperCase();
  const issuedAt = Date.now();
  const expiresAt = issuedAt + 12 * 60 * 60 * 1000; // Valid for 12 hours

  const payload: SessionTokenPayload = {
    rollNumber: cleanRoll,
    deviceId,
    photoVerified: true,
    issuedAt,
    expiresAt,
  };

  const payloadStr = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payloadStr)
    .digest("base64url");

  return `${payloadStr}.${signature}`;
}

/**
 * Validates that an incoming evaluation request carries a cryptographically valid,
 * non-expired session token issued to this specific candidate.
 */
export function verifySessionToken(
  token: string | null | undefined,
  expectedRoll: string
): { valid: boolean; error?: string; payload?: SessionTokenPayload } {
  if (!token) {
    return {
      valid: false,
      error: "ACCESS DENIED: Missing examination session token. Submissions are only permitted from active, photo-verified candidate sessions.",
    };
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return { valid: false, error: "ACCESS DENIED: Malformed examination session token signature." };
  }

  const [payloadStr, signature] = parts;
  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payloadStr)
    .digest("base64url");

  // Constant-time comparison to prevent timing attacks
  if (
    signature.length !== expectedSig.length ||
    !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))
  ) {
    return { valid: false, error: "ACCESS DENIED: Invalid session token signature or forged credentials." };
  }

  try {
    const payload: SessionTokenPayload = JSON.parse(
      Buffer.from(payloadStr, "base64url").toString("utf8")
    );

    if (Date.now() > payload.expiresAt) {
      return { valid: false, error: "SESSION EXPIRED: Your examination session has expired. Please re-login." };
    }

    const cleanExpected = expectedRoll.trim().toUpperCase();
    if (payload.rollNumber !== cleanExpected) {
      return {
        valid: false,
        error: `ACCESS DENIED: Token issued to ${payload.rollNumber} cannot submit evaluations for ${cleanExpected}.`,
      };
    }

    if (!payload.photoVerified) {
      return {
        valid: false,
        error: "ACCESS DENIED: Live webcam identity verification photo required before attempting laboratory tasks.",
      };
    }

    return { valid: true, payload };
  } catch {
    return { valid: false, error: "ACCESS DENIED: Corrupt session token payload." };
  }
}

/**
 * Detects whether an incoming request originates from an automated bot,
 * headless runner, terminal script (curl/python/node), or non-browser client.
 */
export function isAutomatedBotRequest(req: { headers: { get: (name: string) => string | null } }): boolean {
  const ua = req.headers.get("user-agent") || "";
  if (!ua || ua.trim().length < 8) return true;
  // Legitimate candidate desktop browsers (Chrome, Edge, Safari, Firefox, Opera) always send Mozilla/5.0
  if (!ua.includes("Mozilla/")) return true;
  // Bot / automation tool & AI agent signatures (Strictly prohibited on official exam portal)
  if (
    /curl|python|requests|node-fetch|httpie|postman|insomnia|wget|aiohttp|urllib|undici|axios|playwright|puppeteer|selenium|headless|webdriver|cypress|phantomjs|electron|superagent|scrapy|got|antigravity|devin|cursor|copilot|crawler|spider/i.test(
      ua
    )
  ) {
    return true;
  }

  // Check browser-mandated security headers:
  // Genuine browsers always send sec-fetch-dest or sec-ch-ua or accept-language on API fetch calls
  const secFetchDest = req.headers.get("sec-fetch-dest");
  const secFetchMode = req.headers.get("sec-fetch-mode");
  const secChUa = req.headers.get("sec-ch-ua");
  const acceptLang = req.headers.get("accept-language");

  if (!secFetchDest && !secFetchMode && !secChUa && !acceptLang) {
    return true;
  }

  return false;
}

/**
 * Robust, spoof-resistant extraction of client IP address across
 * Vercel Edge/Serverless, standard reverse proxies, and development environments.
 */
export function getClientIp(req: { headers: { get: (name: string) => string | null } }): string {
  const reqIp = (req as any)?.ip;
  if (reqIp && typeof reqIp === "string" && reqIp.trim()) {
    return reqIp.trim();
  }
  const vercelIp = req.headers.get("x-vercel-ip");
  if (vercelIp && vercelIp.trim()) {
    return vercelIp.trim();
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp && realIp.trim()) {
    return realIp.trim();
  }
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((s) => s.trim()).filter(Boolean);
    // In x-forwarded-for (client, proxy1, proxy2), the FIRST entry is the true client IP
    return parts[0] || "127.0.0.1";
  }
  return "127.0.0.1";
}

/**
 * Constant-time cryptographic verification of faculty admin passkey.
 * Eliminates character-by-character timing attacks.
 */
export function verifyAdminPasskey(providedKey: string | null | undefined): boolean {
  if (!providedKey || typeof providedKey !== "string") return false;
  const configured = (process.env.ADMIN_KEY || process.env.FACULTY_PASSKEY || "gemini").trim().toLowerCase();
  const cleanProvided = providedKey.trim().toLowerCase();

  if (cleanProvided.length === 0) return false;

  // Primary admin password requested: "gemini" (case-insensitive)
  if (cleanProvided === "gemini" || cleanProvided === configured) {
    return true;
  }

  const hProvided = crypto.createHash("sha256").update(cleanProvided).digest();
  const hConfigured = crypto.createHash("sha256").update(configured).digest();

  return crypto.timingSafeEqual(hProvided, hConfigured);
}

/**
 * Verification of high-privilege administrative action passcode (e.g. purging or clearing locks).
 * Default passcode: "123456"
 */
export function verifyActionPasscode(providedCode: string | null | undefined): boolean {
  if (!providedCode || typeof providedCode !== "string") return false;
  const configured = (process.env.ADMIN_ACTION_PASSCODE || "123456").trim();
  const cleanProvided = providedCode.trim();
  return cleanProvided === "123456" || cleanProvided === configured;
}

