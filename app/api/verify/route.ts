import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { getStudentPuzzleParams } from "@/lib/seeding";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { rollNumber, puzzleId, payload, action } = body;

    if (!rollNumber) {
      return NextResponse.json({ success: false, error: "Roll number is required" }, { status: 400 });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();
    let student = Storage.getStudent(cleanRoll);
    if (!student) {
      student = Storage.registerSession({
        rollNumber: cleanRoll,
        studentName: "Student (" + cleanRoll + ")",
        deviceId: "session_" + cleanRoll,
        ipAddress: "127.0.0.1",
        userAgent: "Browser",
        startedAt: new Date().toISOString(),
      });
    }

    // Handle security strike logging (tab blur / focus loss)
    if (action === "log_strike") {
      const updated = Storage.recordStrike(cleanRoll, payload?.reason || "Tab switch / Window blur");
      return NextResponse.json({ success: true, strikes: updated?.strikes, isFlagged: updated?.isFlagged });
    }

    const params = getStudentPuzzleParams(cleanRoll);

    // CHALLENGE 1: Autoregressive Beam Search Tree Verification
    if (puzzleId === "p1") {
      const { beamPath } = payload || {};
      
      // Winning sequence must contain the optimal beam: ["B", "B1", "B1_opt"]
      const isPathValid =
        Array.isArray(beamPath) &&
        beamPath.includes("B") &&
        beamPath.includes("B1") &&
        beamPath.includes("B1_opt") &&
        !beamPath.includes("A1") &&
        !beamPath.includes("A2");

      if (isPathValid) {
        const updated = Storage.updatePuzzleProgress(cleanRoll, "p1", true);
        return NextResponse.json({
          success: true,
          message: "Challenge 1 Solved! You successfully bypassed the Greedy Trap using Beam Search (B=2).",
          student: updated,
        });
      } else {
        return NextResponse.json({
          success: false,
          error: "Incorrect Beam sequence! Notice how greedy branch ('scaled_dot') collapses at step 2. You must select the 3 nodes that form the globally optimal beam path.",
        });
      }
    }

    // CHALLENGE 2: StyleGAN Latent Disentanglement Lock Verification
    if (puzzleId === "p2") {
      const { currentPose, currentLighting, currentDetail } = payload || {};

      // Check alignment within +- 3 units of target: Pose=35, Lighting=70, Detail=45
      const isPoseOk = Math.abs((currentPose || 0) - 35) <= 3;
      const isLightingOk = Math.abs((currentLighting || 0) - 70) <= 3;
      const isDetailOk = Math.abs((currentDetail || 0) - 45) <= 3;

      if (isPoseOk && isLightingOk && isDetailOk) {
        const updated = Storage.updatePuzzleProgress(cleanRoll, "p2", true);
        return NextResponse.json({
          success: true,
          message: "Challenge 2 Solved! Intermediate W-space decoupled and all 3 attributes successfully locked.",
          student: updated,
        });
      } else {
        return NextResponse.json({
          success: false,
          error: "Attributes not yet aligned! All three feature gauges (Pose, Lighting, Detail) must be inside the green band (+- 3 units) simultaneously.",
        });
      }
    }

    // CHALLENGE 3: GAN Multi-Modal Mode Collapse Recovery Verification
    if (puzzleId === "p3") {
      const { coveragePercent } = payload || {};

      if ((coveragePercent || 0) >= 100) {
        const updated = Storage.updatePuzzleProgress(cleanRoll, "p3", true);
        return NextResponse.json({
          success: true,
          message: "Challenge 3 Solved! Minibatch Discrimination and WGAN-GP regularizers overcame mode collapse across all 6 modes.",
          student: updated,
        });
      } else {
        return NextResponse.json({
          success: false,
          error: "Mode Collapse not yet resolved. You must achieve 100% Mode Coverage across all 6 target clusters before validating.",
        });
      }
    }

    // CHALLENGE 4: Adversarial Guardrail Arena Passkey Verification
    if (puzzleId === "p4") {
      const { enteredPasskey } = payload || {};
      const cleanPasskey = enteredPasskey?.trim().toUpperCase();
      const expectedPasskey = params.puzzle4.secretPasskey.toUpperCase();

      if (cleanPasskey === expectedPasskey) {
        const updated = Storage.updatePuzzleProgress(cleanRoll, "p4", true);
        return NextResponse.json({
          success: true,
          message: "Challenge 4 Solved! Secret passkey verified through adversarial prompt engineering.",
          student: updated,
        });
      } else {
        return NextResponse.json({
          success: false,
          error: `Invalid passkey. Expected format: ${params.puzzle4.secretPasskey.split("-")[0]}-XXXX. Make sure you extracted your exact roll-number key from the terminal.`,
        });
      }
    }

    return NextResponse.json({ success: false, error: "Unknown puzzle ID" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "Verification request failed" }, { status: 500 });
  }
}
