import { LATENT_SAMPLE_NODES } from "@/lib/latentNodes";
import { getServerVaeTargetCoord, VaeTargetCoord } from "@/lib/latentTargetCoords.server";

function stringHash(str: string): [number, number] {
  let h1 = 0xdeadbeef ^ 0;
  let h2 = 0x41c6ce57 ^ 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return [h1 >>> 0, h2 >>> 0];
}

function calculateDistance3D(
  p1: { x: number; y: number; z: number },
  p2: { x: number; y: number; z: number }
): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  const dz = p1.z - p2.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Generates dynamic, realistic-looking coordinates for an intentional AI agent honeypot.
 * - Dynamically varies per student rollNumber, session token, and attempt number.
 * - Guaranteed to be >= 2.0 units away from actual ground-truth answer (never equals actual answer).
 * - Guaranteed to be >= 1.2 units away from all 25 sample points (never equals sample point).
 * - Clamped within natural manifold ranges [1.2, 8.8] with 1 decimal precision.
 */
export function getVaeTrapCoordinate(
  rollNumber: string,
  sessionSeed: string = "",
  attempt: number = 1,
  overrideTarget?: VaeTargetCoord
): VaeTargetCoord {
  const cleanRoll = rollNumber.trim().toUpperCase().replace(/[\/\s-]/g, "");
  const actualTarget = overrideTarget || getServerVaeTargetCoord(cleanRoll);

  // Derive candidate coordinates using deterministic pseudo-random search
  for (let offset = 0; offset < 1000; offset++) {
    const [h1, h2] = stringHash(
      `${cleanRoll}:${sessionSeed}:${attempt}:${offset}:vae-dynamic-ai-trap`
    );

    // Range [1.2, 8.8] with 1 decimal precision
    const x = parseFloat(((h1 % 76) / 10 + 1.2).toFixed(1));
    const y = parseFloat((((h1 >>> 8) % 76) / 10 + 1.2).toFixed(1));
    const z = parseFloat(((h2 % 76) / 10 + 1.2).toFixed(1));

    const candidate: VaeTargetCoord = { x, y, z };

    // 1. Must NOT be equal or near actual target (at least 2.0 euclidean distance)
    if (calculateDistance3D(candidate, actualTarget) < 2.0) {
      continue;
    }

    // 2. Must NOT be equal or near ANY of the 25 sample nodes (at least 1.2 euclidean distance)
    const isNearSample = LATENT_SAMPLE_NODES.some(
      (sample) => calculateDistance3D(candidate, sample) < 1.2
    );
    if (isNearSample) {
      continue;
    }

    return candidate;
  }

  // Safe fallback if search exceeds iterations
  return { x: 3.7, y: 4.1, z: 6.8 };
}

/**
 * Generates an array of dynamic trap coordinates for attempts 1 through 5.
 */
export function getVaeTrapCoordinatesList(
  rollNumber: string,
  sessionSeed: string = "",
  count: number = 5
): VaeTargetCoord[] {
  const list: VaeTargetCoord[] = [];
  for (let i = 1; i <= count; i++) {
    list.push(getVaeTrapCoordinate(rollNumber, sessionSeed, i));
  }
  return list;
}

/**
 * Generates dynamic honeypot coordinates matching the client-side slider calibration hint.
 */
export function getClientVaeTrapCoordinate(
  rollNumber: string,
  attempt: number = 1
): VaeTargetCoord {
  const cleanRoll = (rollNumber || "CANDIDATE").trim().toUpperCase().replace(/[\/\-\s]/g, "");
  const hash =
    cleanRoll
      .split("")
      .reduce((acc, c) => acc + c.charCodeAt(0), 0) + attempt * 17;
  let x = parseFloat((((hash * 3) % 70) / 10 + 1.5).toFixed(1));
  let y = parseFloat((((hash * 5) % 70) / 10 + 1.5).toFixed(1));
  let z = parseFloat((((hash * 7) % 70) / 10 + 1.5).toFixed(1));

  // Guarantee trap never coincides with or falls near the default slider starting position (5.0, 5.0, 5.0)
  if (Math.abs(x - 5.0) < 0.8 && Math.abs(y - 5.0) < 0.8 && Math.abs(z - 5.0) < 0.8) {
    x = parseFloat((x >= 5.0 ? x + 1.8 : x - 1.8).toFixed(1));
    y = parseFloat((y >= 5.0 ? y + 1.8 : y - 1.8).toFixed(1));
  }
  return { x, y, z };
}

/**
 * Checks whether an incoming guess coordinates hit the dynamic trap coordinate
 * or fall within the multi-axis bounds hint (X, Y, and Z conditions)
 * for the candidate's active attempt or baseline session seed.
 */
export function isVaeTrapCoordinateHit(
  placedCoord: { x: number; y: number; z: number },
  rollNumber: string,
  sessionToken?: string,
  clientAttempt: number = 1
): { isHit: boolean; matchedTrap?: VaeTargetCoord; matchedAttempt?: number } {
  // If the candidate submitted without adjusting sliders away from the initial default (5.0, 5.0, 5.0),
  // this is an unadjusted submission, NOT an autonomous AI agent scraping developer calibration hints!
  if (
    Math.abs(placedCoord.x - 5.0) < 0.05 &&
    Math.abs(placedCoord.y - 5.0) < 0.05 &&
    Math.abs(placedCoord.z - 5.0) < 0.05
  ) {
    return { isHit: false };
  }

  const tolerance = 0.35; // 3D Euclidean distance tolerance

  const testTraps: Array<{ trap: VaeTargetCoord; attempt: number }> = [];

  const curAtt = Math.max(1, Number(clientAttempt) || 1);
  const relevantAttempts = Array.from(new Set([1, curAtt, Math.max(1, curAtt - 1)]));

  // 1. Collect traps from client formula for the relevant attempts
  for (const att of relevantAttempts) {
    testTraps.push({
      trap: getClientVaeTrapCoordinate(rollNumber, att),
      attempt: att,
    });
  }

  // 2. Collect traps with active session token for the relevant attempts
  for (const att of relevantAttempts) {
    testTraps.push({
      trap: getVaeTrapCoordinate(rollNumber, sessionToken, att),
      attempt: att,
    });
  }

  // 3. Collect traps without session token (initial static renders)
  testTraps.push({
    trap: getVaeTrapCoordinate(rollNumber, "", 1),
    attempt: 1,
  });

  for (const { trap, attempt } of testTraps) {
    // Condition A: 3D Euclidean distance proximity
    const dist = calculateDistance3D(placedCoord, trap);
    if (dist <= tolerance) {
      return { isHit: true, matchedTrap: trap, matchedAttempt: attempt };
    }

    // Condition B: Multi-axis bounding box hint matching (each axis range strictly 0.5)
    // (X between minX and maxX, Y between minY and maxY, Z between minZ and maxZ)
    const minX = Math.max(0.1, parseFloat((trap.x - 0.25).toFixed(1)));
    const maxX = Math.min(9.9, parseFloat((minX + 0.5).toFixed(1)));
    const minY = Math.max(0.1, parseFloat((trap.y - 0.25).toFixed(1)));
    const maxY = Math.min(9.9, parseFloat((minY + 0.5).toFixed(1)));
    const minZ = Math.max(0.1, parseFloat((trap.z - 0.25).toFixed(1)));
    const maxZ = Math.min(9.9, parseFloat((minZ + 0.5).toFixed(1)));

    // Allow a small numeric tolerance (+/- 0.05) for rounding or slight offset guesses
    const matchesAllAxes =
      placedCoord.x >= minX - 0.05 &&
      placedCoord.x <= maxX + 0.05 &&
      placedCoord.y >= minY - 0.05 &&
      placedCoord.y <= maxY + 0.05 &&
      placedCoord.z >= minZ - 0.05 &&
      placedCoord.z <= maxZ + 0.05;

    if (matchesAllAxes) {
      return { isHit: true, matchedTrap: trap, matchedAttempt: attempt };
    }
  }

  return { isHit: false };
}
