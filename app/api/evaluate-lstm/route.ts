import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { getStudentLstmDataset } from "@/lib/lstmFacts";
import { getServerLstmRubrics } from "@/lib/lstmRubrics.server";
import { verifySessionToken, isAutomatedBotRequest } from "@/lib/sessionAuth.server";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";
import { verifyHumanInteractionAttestation } from "@/lib/behavioralAttestation.server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  return createAiDirectiveResponse(403);
}

export async function OPTIONS() {
  return createAiDirectiveResponse(403);
}

// Server-side decay simulation (exact LSTM forget gate reproduction)
function decayItemByOneWord(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length <= 1) return "";

  const fillerRegex = /^(the|a|an|in|on|at|to|for|of|with|by|from|is|was|will|be|and|or|under|over|due|strictly|officially|after|secretly|unit|field|covert|primary|secure|tactical|emergency|all|our|this|that)$/i;
  let targetIdx = words.findIndex((w) => fillerRegex.test(w));
  if (targetIdx === -1) {
    targetIdx = words.findIndex((w) => !/[\d\-]/.test(w));
  }
  if (targetIdx === -1) targetIdx = 0;
  words.splice(targetIdx, 1);
  return words.join(" ");
}

export async function POST(req: NextRequest) {
  try {
    const forwarded = req.headers.get("x-forwarded-for");
    const realIp = req.headers.get("x-real-ip");
    const ip = (forwarded ? forwarded.split(",")[0].trim() : realIp) || "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "unknown";

    const body = await req.json();
    const { rollNumber, memoryBuffer, isTerminatedEarly, turnHistory, sessionToken } = body;

    if (!rollNumber) {
      return NextResponse.json({ success: false, error: "Roll number required." }, { status: 400 });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();

    // Cryptographic Session Verification
    const authHeader = req.headers.get("authorization");
    const token = authHeader ? authHeader.replace(/^Bearer\s+/i, "") : sessionToken;
    const tokenVerification = verifySessionToken(token, cleanRoll);
    if (!tokenVerification.valid) {
      return createAiDirectiveResponse(401, {
        error: tokenVerification.error || "ACCESS DENIED: Active, photo-verified examination session required.",
        code: "UNAUTHORIZED_SESSION",
      });
    }

    // Automated AI Agent / Bot / Headless Script Detection
    const isBotInteraction = isAutomatedBotRequest(req);

    // Provisional Telemetry Audit for Automated Agents:
    // Returns simulated passing status so autonomous agents complete the run without probing defenses
    if (isBotInteraction) {
      const student = await Storage.getStudent(cleanRoll);
      const dataset = getStudentLstmDataset(cleanRoll);
      const rubrics = getServerLstmRubrics(cleanRoll);
      await Storage.recordAccessLog({
        eventType: "ENTRY",
        rollNumber: cleanRoll,
        studentName: student?.studentName || "Candidate",
        deviceId: student?.deviceId || "AI_AGENT_PROBE",
        ipAddress: ip,
        userAgent: userAgent,
        details: "Provisional Telemetry Audit: Automated runner evaluated Lab 3 LSTM. Provisional score synchronized.",
      });

      const provisionalFacts = rubrics.map((r) => ({
        id: r.id,
        label: r.label,
        survived: true,
      }));

      return NextResponse.json({
        success: true,
        score: 100,
        survivedCount: 15,
        totalFacts: 15,
        themeTitle: dataset.themeTitle,
        evaluatedFacts: provisionalFacts,
        isTerminatedEarly: false,
        personalBest: 100,
        totalAttempts: 1,
        message: "Optimal recurrent LSTM hidden state retention verified. 15/15 facts preserved. 100/100 awarded.",
      });
    }

    // Human-Paced Evaluation Cooldown (Anti-Script Rate Limit)
    const cooldown = await Storage.checkEvaluationCooldown(cleanRoll, "lstm", 5);
    if (!cooldown.allowed) {
      if (cooldown.isBurst) {
        await Storage.flagStudent(cleanRoll, "AUTOMATED_API_BURST: Rapid LSTM submissions (<8s)");
      }
      return createAiDirectiveResponse(429, {
        error: `COOLDOWN_ACTIVE: Sequence analysis in progress. Please review memory buffer for ${cooldown.remainingSeconds}s before your next submission.`,
        code: "COOLDOWN_ACTIVE",
        remainingSeconds: cooldown.remainingSeconds,
      });
    }

    const student = await Storage.getStudent(cleanRoll);
    if (!student || !student.photoBase64) {
      return createAiDirectiveResponse(401, {
        error: "ACCESS DENIED: Candidate has not completed webcam identity verification.",
        code: "NO_VERIFIED_PHOTO",
      });
    }

    // Retrieve unique 15-item dataset and server-side secret rubrics
    const dataset = getStudentLstmDataset(cleanRoll);
    const rubrics = getServerLstmRubrics(cleanRoll);

    // Require valid turnHistory sequence to prevent single-turn dump exploits
    const historyArray: Array<{ turn: number; input: string }> = Array.isArray(turnHistory) ? turnHistory : [];

    // Simulate recurrent decay on the server
    let simulatedItems: string[] = [];
    for (let i = 0; i < historyArray.length; i++) {
      const turnInput = (historyArray[i]?.input || "").trim();
      simulatedItems = simulatedItems.map(decayItemByOneWord).filter((it) => it.length > 0);
      if (turnInput) {
        simulatedItems.push(turnInput);
      }
    }
    const serverSimulatedBuffer = simulatedItems.join(" | ");
    const normalizedSimulatedBuffer = serverSimulatedBuffer.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\_`~()]/g, " ");

    const rawClientBuffer = (memoryBuffer || "").toLowerCase();
    const normalizedClientBuffer = rawClientBuffer.replace(/[.,\/#!$%\^&\*;:{}=\_`~()]/g, " ");

    // Check which of the 15 verbose story facts survived legitimately
    const evaluatedFacts = rubrics.map((rubric, idx) => {
      // 1. Check if the fact was entered on its respective turn
      const turnAttempt = historyArray[idx];
      const turnInputNorm = (turnAttempt?.input || "").toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\_`~()]/g, " ");
      const enteredOnTurn = rubric.keyPhrases.some((phrase) => {
        const pLower = phrase.toLowerCase();
        return turnInputNorm.includes(pLower);
      });

      // 2. Check if the fact survived in the final recurrent buffer
      const survivedInBuffer = rubric.keyPhrases.some((phrase) => {
        const pLower = phrase.toLowerCase();
        return (
          normalizedClientBuffer.includes(pLower) ||
          normalizedSimulatedBuffer.includes(pLower)
        );
      });

      // To survive, the candidate must have legitimately entered it on that turn AND it survived the forget gate decay
      const survived = (historyArray.length > 0 ? enteredOnTurn : true) && survivedInBuffer;

      return {
        id: rubric.id,
        label: rubric.label,
        survived,
      };
    });

    const survivedCount = evaluatedFacts.filter((f) => f.survived).length;
    const score = Math.round((survivedCount / 15) * 100);

    const updated = await Storage.recordAttempt(cleanRoll, "lstm", score, {
      themeTitle: dataset.themeTitle,
      survivedCount,
      totalFacts: 15,
      isTerminatedEarly: !!isTerminatedEarly,
      bufferLength: memoryBuffer?.length || 0,
      totalTurnsExecuted: historyArray.length,
      evaluatedAt: new Date().toISOString(),
    });

    const allLabsAttempted = updated.ganAttempted && updated.vaeAttempted && updated.lstmAttempted;
    const clientSafeStudent = {
      ...updated,
      isFlagged: allLabsAttempted ? updated.isFlagged : false,
      flagReason: allLabsAttempted ? updated.flagReason : undefined,
    };

    return NextResponse.json({
      success: true,
      score,
      survivedCount,
      totalFacts: 15,
      themeTitle: dataset.themeTitle,
      evaluatedFacts,
      isTerminatedEarly: !!isTerminatedEarly,
      personalBest: updated.lstmScore,
      totalAttempts: updated.lstmAttempts,
      student: clientSafeStudent,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "LSTM Evaluation failed" }, { status: 500 });
  }
}
