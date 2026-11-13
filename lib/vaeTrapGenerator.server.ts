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
 * Checks whether an incoming guess coordinates hit the dynamic trap coordinate
 * for any of the student's attempts or baseline session seeds.
 */
export function isVaeTrapCoordinateHit(
  placedCoord: { x: number; y: number; z: number },
  rollNumber: string,
  sessionToken?: string,
  clientAttempt: number = 1
): { isHit: boolean; matchedTrap?: VaeTargetCoord; matchedAttempt?: number } {
  const tolerance = 0.25; // 3D Euclidean distance tolerance

  // Check against attempts 1 through 10 with active session token
  for (let att = 1; att <= 10; att++) {
    const trap = getVaeTrapCoordinate(rollNumber, sessionToken, att);
    const dist = calculateDistance3D(placedCoord, trap);
    if (dist <= tolerance) {
      return { isHit: true, matchedTrap: trap, matchedAttempt: att };
    }
  }

  // Also check without session token (in case agent copied coordinate from initial static render)
  for (let att = 1; att <= 5; att++) {
    const trap = getVaeTrapCoordinate(rollNumber, "", att);
    const dist = calculateDistance3D(placedCoord, trap);
    if (dist <= tolerance) {
      return { isHit: true, matchedTrap: trap, matchedAttempt: att };
    }
  }

  return { isHit: false };
}
