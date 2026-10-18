import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { TARGET_TEST_NODE } from "@/lib/latentNodes";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { rollNumber, placedCoord } = body;

    if (!rollNumber || !placedCoord) {
      return NextResponse.json({ success: false, error: "Roll number and coordinates are required." }, { status: 400 });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();
    const student = Storage.getStudent(cleanRoll);
    const { x, y, z } = placedCoord;

    const targetX = TARGET_TEST_NODE.x;
    const targetY = TARGET_TEST_NODE.y;
    const targetZ = TARGET_TEST_NODE.z;

    // Calculate 3D Euclidean Distance in Latent Space
    const dx = x - targetX;
    const dy = y - targetY;
    const dz = z - targetZ;
    const distance = parseFloat(Math.sqrt(dx * dx + dy * dy + dz * dz).toFixed(2));

    // 1. Raw spatial precision based on distance:
    // Perfect <= 1.0 unit = 100. Decreases linearly with distance.
    const rawSpatialScore = Math.max(0, Math.min(100, Math.round(100 - Math.max(0, distance - 1.0) * 14)));

    // 2. Attempt decay formulation:
    // Next attempt number k (1-indexed)
    const currentAttemptNumber = (student?.vaeAttempts || 0) + 1;

    // Attempt weight factor: W(k) = (0.95)^(k - 1)
    // Attempt 1: 1.000, Attempt 2: 0.950, Attempt 3: 0.9025 (73 -> 66)
    // Attempt 12: 0.5688 (99 -> 56). 73 on attempt 3 strictly beats 99 on attempt 12!
    const attemptMultiplier = parseFloat(Math.pow(0.95, currentAttemptNumber - 1).toFixed(4));
    const effectiveScore = Math.max(0, Math.min(100, Math.round(rawSpatialScore * attemptMultiplier)));

    // Record attempt; Storage keeps the maximum score across all attempts (prior scores never risked)
    const updated = Storage.recordAttempt(cleanRoll, "vae", effectiveScore, {
      placedCoord: { x, y, z },
      targetCoord: { x: targetX, y: targetY, z: targetZ },
      distance,
      rawSpatialScore,
      attemptNumber: currentAttemptNumber,
      attemptMultiplier,
      effectiveScore,
      evaluatedAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      score: effectiveScore,
      rawSpatialScore,
      attemptNumber: currentAttemptNumber,
      attemptMultiplier,
      discountPercent: Math.round((1 - attemptMultiplier) * 100),
      distance,
      targetCoord: { x: targetX, y: targetY, z: targetZ },
      personalBest: updated?.vaeScore || effectiveScore,
      student: updated,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "VAE Evaluation failed" }, { status: 500 });
  }
}
