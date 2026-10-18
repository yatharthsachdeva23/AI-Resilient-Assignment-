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
    const { x, y, z } = placedCoord;

    const targetX = TARGET_TEST_NODE.x;
    const targetY = TARGET_TEST_NODE.y;
    const targetZ = TARGET_TEST_NODE.z;

    // Calculate 3D Euclidean Distance in Latent Space
    const dx = x - targetX;
    const dy = y - targetY;
    const dz = z - targetZ;
    const distance = parseFloat(Math.sqrt(dx * dx + dy * dy + dz * dz).toFixed(2));

    // Scoring formula: Under 1.2 units distance = 100 pts. Decreases linearly with distance.
    let score = Math.max(0, Math.min(100, Math.round(100 - Math.max(0, distance - 1.0) * 14)));

    const updated = Storage.recordAttempt(cleanRoll, "vae", score, {
      placedCoord: { x, y, z },
      targetCoord: { x: targetX, y: targetY, z: targetZ },
      distance,
      evaluatedAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      score,
      distance,
      targetCoord: { x: targetX, y: targetY, z: targetZ },
      student: updated,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "VAE Evaluation failed" }, { status: 500 });
  }
}
