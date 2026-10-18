import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { getStudentVaeTarget } from "@/lib/latentNodes";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { rollNumber, placedCoord, clientAttempt } = body;

    if (!rollNumber || !placedCoord) {
      return NextResponse.json({ success: false, error: "Roll number and coordinates are required." }, { status: 400 });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();
    const student = await Storage.getStudent(cleanRoll);
    const { x, y, z } = placedCoord;

    // Retrieve unique VAE target entity and ground-truth coordinates for this student
    const studentTarget = getStudentVaeTarget(cleanRoll);
    const targetX = studentTarget.x;
    const targetY = studentTarget.y;
    const targetZ = studentTarget.z;

    // Calculate 3D Euclidean Distance in Latent Space
    const dx = x - targetX;
    const dy = y - targetY;
    const dz = z - targetZ;
    const distance = parseFloat(Math.sqrt(dx * dx + dy * dy + dz * dz).toFixed(2));

    // 1. Raw spatial precision based on distance:
    // Perfect distance <= 1.0 unit = 100. Decreases linearly with distance.
    const rawSpatialScore = Math.max(0, Math.min(100, Math.round(100 - Math.max(0, distance - 1.0) * 14)));

    // 2. Guaranteed attempt count calculation:
    // Take the higher of the server's tracked attempts and the client's session attempt counter
    const currentAttemptNumber = Math.max(
      (student?.vaeAttempts || 0) + 1,
      Number(clientAttempt) || 1
    );

    // Attempt weight factor: W(k) = (0.95)^(k - 1)
    // Attempt 1: 1.000 (power 0), Attempt 2: 0.950 (power 1), Attempt 3: 0.9025 (power 2)
    // Attempt 12: 0.5688 (power 11). Guaranteed to diminish score with reattempts!
    const attemptMultiplier = parseFloat(Math.pow(0.95, currentAttemptNumber - 1).toFixed(4));
    const effectiveScore = Math.max(0, Math.min(100, Math.round(rawSpatialScore * attemptMultiplier)));

    // Record attempt; Storage keeps the maximum score across all attempts (prior scores never risked)
    const updated = await Storage.recordAttempt(cleanRoll, "vae", effectiveScore, {
      targetName: studentTarget.name,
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
      targetName: studentTarget.name,
      targetCoord: { x: targetX, y: targetY, z: targetZ },
      personalBest: updated.vaeScore,
      totalAttempts: updated.vaeAttempts,
      student: updated,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "VAE Evaluation failed" }, { status: 500 });
  }
}
