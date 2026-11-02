/**
 * Server-Side Ground Truth Coordinates for DTU IT429 VAE Latent Space Evaluation.
 * This file is STRICTLY SERVER-ONLY.
 * NEVER import this file into any 'use client' component or client-accessible bundle!
 */

export interface VaeTargetCoord {
  x: number;
  y: number;
  z: number;
}

export const SERVER_VAE_TARGET_COORDS: Record<string, VaeTargetCoord> = {
  // 15 Official DTU Students
  "23CS385": { x: 7.8, y: 1.2, z: 8.5 },
  "23CS429": { x: 6.5, y: 9.4, z: 4.2 },
  "23IT41":  { x: 8.8, y: 4.5, z: 3.0 },
  "23IT44":  { x: 4.2, y: 8.6, z: 9.2 },
  "23IT143": { x: 7.2, y: 7.8, z: 6.5 },
  "23IT149": { x: 8.2, y: 8.2, z: 2.8 },
  "23IT163": { x: 3.5, y: 2.0, z: 8.8 },
  "23IT167": { x: 6.0, y: 5.2, z: 5.5 },
  "23IT178": { x: 2.8, y: 8.8, z: 7.8 },
  "23IT180": { x: 5.5, y: 1.8, z: 6.2 },
  "23IT206": { x: 9.1, y: 6.2, z: 8.0 },
  "23IT209": { x: 4.0, y: 2.5, z: 9.5 },
  "23ME53":  { x: 3.2, y: 7.0, z: 1.5 },
  "23ME281": { x: 8.0, y: 3.0, z: 5.0 },
  "23SE85":  { x: 1.5, y: 6.5, z: 9.0 },

  // Dedicated Testing Accounts
  "23IT991": { x: 5.0, y: 5.0, z: 5.0 },
  "23TEST01": { x: 5.0, y: 5.0, z: 5.0 },
  "23IT992": { x: 2.0, y: 8.0, z: 3.0 },
  "23TEST02": { x: 2.0, y: 8.0, z: 3.0 },
  "23IT993": { x: 8.0, y: 2.0, z: 7.0 },
  "23TEST03": { x: 8.0, y: 2.0, z: 7.0 },
};

export function getServerVaeTargetCoord(rollNumber: string): VaeTargetCoord {
  const clean = rollNumber.trim().toUpperCase().replace(/[\/\s-]/g, "");
  if (SERVER_VAE_TARGET_COORDS[clean]) {
    return SERVER_VAE_TARGET_COORDS[clean];
  }
  // Deterministic fallback based on roll string hash
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash << 5) - hash + clean.charCodeAt(i);
    hash |= 0;
  }
  const x = parseFloat((Math.abs(hash % 90) / 10 + 0.5).toFixed(1));
  const y = parseFloat((Math.abs((hash >> 3) % 90) / 10 + 0.5).toFixed(1));
  const z = parseFloat((Math.abs((hash >> 6) % 90) / 10 + 0.5).toFixed(1));
  return { x, y, z };
}
