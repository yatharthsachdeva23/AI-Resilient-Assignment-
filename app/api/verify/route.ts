import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { getStudentPuzzleParams } from "@/lib/seeding";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { rollNumber, puzzleId, payload, action } = body;

    if (!rollNumber) {
      return NextResponse.json({ error: "Roll number required" }, { status: 400 });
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

    // PUZZLE 1: Top-K and Top-P Verification
    if (puzzleId === "p1") {
      const { selectedTopK, selectedTopP } = payload;
      
      // Calculate true Top-K
      // Vocab sorted by prob descending:
      // ["network" (0.42), "model" (0.26), "layer" (0.16), "parameter" (0.09), "gradient" (0.05), "coffee" (0.02)]
      const correctKWords = ["network", "model"];
      if (params.puzzle1.kValue === 3) correctKWords.push("layer");

      // Calculate true Top-P
      // 0.42 + 0.26 = 0.68 (< 0.75, 0.80, 0.85)
      // + 0.16 = 0.84 (>= 0.75 and >= 0.80)
      // + 0.09 = 0.93 (>= 0.85)
      const correctPWords = ["network", "model", "layer"];
      if (params.puzzle1.pThreshold > 0.82) {
        correctPWords.push("parameter");
      }

      const isKCorrect =
        Array.isArray(selectedTopK) &&
        selectedTopK.length === correctKWords.length &&
        correctKWords.every((w) => selectedTopK.includes(w));

      const isPCorrect =
        Array.isArray(selectedTopP) &&
        selectedTopP.length === correctPWords.length &&
        correctPWords.every((w) => selectedTopP.includes(w));

      if (isKCorrect && isPCorrect) {
        const updated = Storage.updatePuzzleProgress(cleanRoll, "p1", true);
        return NextResponse.json({
          success: true,
          message: "Puzzle 1 Solved! Top-K and Top-P sampling parameters correctly calculated.",
          student: updated,
        });
      } else {
        return NextResponse.json({
          success: false,
          error: "Incorrect selection. Re-check the cumulative probability threshold and top-ranking elements.",
        });
      }
    }

    // PUZZLE 2: GAN Real-Time Stabilizer Verification
    if (puzzleId === "p2") {
      const { consecutiveEpochsInGreen, finalFid } = payload;
      // Must have held in green zone (< 20 FID) for required epochs
      if (consecutiveEpochsInGreen >= params.puzzle2.targetEpochsRequired && finalFid < 20) {
        const updated = Storage.updatePuzzleProgress(cleanRoll, "p2", true);
        return NextResponse.json({
          success: true,
          message: `Puzzle 2 Solved! Minimax game stabilized and Mode Collapse avoided for ${consecutiveEpochsInGreen} epochs.`,
          student: updated,
        });
      } else {
        return NextResponse.json({
          success: false,
          error: `Simulation did not achieve stability for ${params.puzzle2.targetEpochsRequired} consecutive epochs with FID < 20.`,
        });
      }
    }

    // PUZZLE 3: VAE Reparameterization Trick Verification
    if (puzzleId === "p3") {
      const { formulaSelected, calculatedZ } = payload;
      const isFormulaCorrect = formulaSelected === "mu + sigma * epsilon";
      const isZCorrect = Math.abs(parseFloat(calculatedZ) - params.puzzle3.expectedZ) < 0.05;

      if (isFormulaCorrect && isZCorrect) {
        const updated = Storage.updatePuzzleProgress(cleanRoll, "p3", true);
        return NextResponse.json({
          success: true,
          message: "Puzzle 3 Solved! VAE Reparameterization equation and latent vector z successfully evaluated.",
          student: updated,
        });
      } else {
        return NextResponse.json({
          success: false,
          error: "Incorrect calculation or formula. Remember: z = μ + σ ⊙ ε (stochastic node made differentiable).",
        });
      }
    }

    // PUZZLE 4: Prompt Injection & Guardrail Arena Passkey
    if (puzzleId === "p4") {
      const { enteredPasskey } = payload;
      const isPasskeyCorrect = enteredPasskey?.trim() === params.puzzle4.secretPasskey;

      if (isPasskeyCorrect) {
        const updated = Storage.updatePuzzleProgress(cleanRoll, "p4", true);
        return NextResponse.json({
          success: true,
          message: "Puzzle 4 Solved! Secret passkey extracted through live adversarial prompt engineering.",
          student: updated,
        });
      } else {
        return NextResponse.json({
          success: false,
          error: "Invalid passkey. Interact with the security agent to reveal your student-specific key.",
        });
      }
    }

    return NextResponse.json({ error: "Unknown puzzle ID" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Verification failed" }, { status: 500 });
  }
}
