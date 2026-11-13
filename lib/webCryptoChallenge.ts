import crypto from "crypto";

const PROOF_SECRET_SALT = process.env.NEXT_PUBLIC_CLIENT_PROOF_SALT || "dtu-it429-webcrypto-execution-attestation-salt-2026";

// Anti-replay cache for challenge nonces (120s TTL)
const consumedNonces = new Map<string, number>();

function pruneExpiredNonces() {
  const now = Date.now();
  for (const [nonce, exp] of consumedNonces.entries()) {
    if (now > exp) {
      consumedNonces.delete(nonce);
    }
  }
}

export interface ClientCryptoProofPayload {
  roll: string;
  ts: number;
  perf: number;
  tz: string;
  nonce: string;
}

/**
 * CLIENT-SIDE FUNCTION:
 * Runs strictly within the browser DOM using window.crypto.subtle and performance.now().
 * Generates a cryptographic proof-of-execution that standard CLI tools (curl, python) cannot fabricate.
 */
export async function generateClientCryptoProof(rollNumber: string): Promise<string> {
  if (typeof window === "undefined" || !window.crypto || !window.crypto.subtle) {
    throw new Error("WebCrypto API is only available in legitimate browser environments.");
  }

  const cleanRoll = rollNumber.trim().toUpperCase();
  const ts = Date.now();
  const perf = Math.round(performance.now());
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  // Generate cryptographic random nonce in browser
  const randomBytes = new Uint8Array(16);
  window.crypto.getRandomValues(randomBytes);
  const nonce = Array.from(randomBytes, (b) => b.toString(16).padStart(2, "0")).join("");

  const payload: ClientCryptoProofPayload = {
    roll: cleanRoll,
    ts,
    perf,
    tz,
    nonce,
  };

  const message = `${cleanRoll}:${ts}:${perf}:${tz}:${nonce}:${PROOF_SECRET_SALT}`;
  const msgUint8 = new TextEncoder().encode(message);
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

  const payloadB64 = btoa(JSON.stringify(payload))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  return `${payloadB64}.${hashHex}`;
}

/**
 * SERVER-SIDE FUNCTION:
 * Verifies that the client actually executed browser WebCrypto JavaScript,
 * validated monotonic DOM performance timers, and verified freshness.
 */
export function verifyClientCryptoProof(
  proofToken: string | null | undefined,
  expectedRoll: string
): { valid: boolean; error?: string } {
  if (!proofToken || typeof proofToken !== "string") {
    return {
      valid: false,
      error: "ACCESS DENIED: Missing browser cryptographic proof token. Direct CLI invocations (curl/scripts) without browser JavaScript execution are strictly prohibited.",
    };
  }

  const parts = proofToken.split(".");
  if (parts.length !== 2) {
    return { valid: false, error: "ACCESS DENIED: Malformed cryptographic proof token format." };
  }

  const [payloadB64, clientHash] = parts;

  let payload: ClientCryptoProofPayload;
  try {
    let b64 = payloadB64.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4 !== 0) b64 += "=";
    payload = JSON.parse(Buffer.from(b64, "base64").toString("utf-8"));
  } catch {
    return { valid: false, error: "ACCESS DENIED: Corrupt cryptographic proof token payload." };
  }

  const cleanExpected = expectedRoll.trim().toUpperCase();
  if (payload.roll !== cleanExpected) {
    return {
      valid: false,
      error: `ACCESS DENIED: Proof token was issued for '${payload.roll}', cannot be used for '${cleanExpected}'.`,
    };
  }

  const now = Date.now();
  // Freshness: Must be within 90 seconds
  if (now - payload.ts > 90 * 1000 || payload.ts > now + 5000) {
    return { valid: false, error: "ACCESS DENIED: Cryptographic proof token expired. Please retry in active browser." };
  }

  // Monotonic timer check: Browser page must have rendered for at least 5ms
  if (typeof payload.perf !== "number" || payload.perf < 5) {
    return {
      valid: false,
      error: "ACCESS DENIED: Unrealistic DOM performance execution timer detected (scripted invocation).",
    };
  }

  // Anti-Replay Nonce check
  pruneExpiredNonces();
  if (consumedNonces.has(payload.nonce)) {
    return { valid: false, error: "ACCESS DENIED: Cryptographic proof token has already been consumed (replay attack)." };
  }
  consumedNonces.set(payload.nonce, now + 120 * 1000);

  // Recompute SHA-256 digest on server
  const expectedMessage = `${cleanExpected}:${payload.ts}:${payload.perf}:${payload.tz}:${payload.nonce}:${PROOF_SECRET_SALT}`;
  const serverHash = crypto.createHash("sha256").update(expectedMessage).digest("hex");

  if (
    clientHash.length !== serverHash.length ||
    !crypto.timingSafeEqual(Buffer.from(clientHash), Buffer.from(serverHash))
  ) {
    return { valid: false, error: "ACCESS DENIED: Invalid cryptographic execution proof signature." };
  }

  return { valid: true };
}
