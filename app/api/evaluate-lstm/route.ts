import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { getStudentLstmDataset } from "@/lib/lstmFacts";
import { getServerLstmRubrics } from "@/lib/lstmRubrics.server";
import { getAssignedPuzzleKey } from "@/lib/studentRoster";
import { verifySessionToken, isAutomatedBotRequest, getClientIp } from "@/lib/sessionAuth.server";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";
import { verifyHumanInteractionAttestation } from "@/lib/behavioralAttestation.server";
import { decayLine, levenshteinDistance } from "@/lib/lstmDecay.server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  return createAiDirectiveResponse(403);
}

export async function OPTIONS() {
  return createAiDirectiveResponse(403);
}


export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);

    // Examination Window Dynamic Lock Check
    if (await Storage.getExamLocked()) {
      return createAiDirectiveResponse(403, {
        code: "EXAMINATION_LOCKED",
        error: "EXAMINATION CONCLUDED: The examination submission window for DTU IT429 has officially concluded and candidate sessions are now locked for academic evaluation. Thank you for attempting.",
      });
    }

    const userAgent = req.headers.get("user-agent") || "unknown";

    // 0. Scanner Lockout Check
    if (await Storage.isIpScannerLocked(ip)) {
      return createAiDirectiveResponse(403, {
        code: "SCANNER_IP_LOCKED",
        error: "ACCESS DENIED: IP address temporarily locked.",
      });
    }

    // 1. Sliding window IP rate limit (max 15 requests per 60s)
    const ipRateLimit = await Storage.checkRateLimit(ip, "evaluate_lstm", 15, 60);
    if (!ipRateLimit.allowed) {
      return createAiDirectiveResponse(429, {
        code: "RATE_LIMIT_EXCEEDED",
        error: "TOO MANY REQUESTS: High evaluation request velocity. Please wait 60 seconds.",
      });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      await Storage.recordScanFailure(ip);
      return createAiDirectiveResponse(400, { error: "Invalid request payload format.", code: "INVALID_BODY" });
    }

    const { rollNumber, memoryBuffer, isTerminatedEarly, turnHistory, sessionToken } = body;

    if (!rollNumber) {
      return NextResponse.json({ success: false, error: "Roll number required." }, { status: 400 });
    }

    // Bound memoryBuffer and turnHistory size to prevent memory/CPU starvation
    if (typeof memoryBuffer === "string" && memoryBuffer.length > 5000) {
      return NextResponse.json({ success: false, error: "Memory buffer payload exceeds allowable size." }, { status: 400 });
    }
    if (Array.isArray(turnHistory) && turnHistory.length > 50) {
      return NextResponse.json({ success: false, error: "Turn history exceeds allowable length." }, { status: 400 });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();

    // 2. Cryptographic Session Verification
    const authHeader = req.headers.get("authorization");
    const token = (authHeader ? authHeader.replace(/^Bearer\s+/i, "") : sessionToken) as string;
    const tokenVerification = verifySessionToken(token, cleanRoll);
    if (!tokenVerification.valid) {
      await Storage.recordScanFailure(ip);
      return createAiDirectiveResponse(401, {
        error: tokenVerification.error || "ACCESS DENIED: Active, photo-verified examination session required.",
        code: "UNAUTHORIZED_SESSION",
      });
    }

    // 3. Behavioral Attestation & Automated AI Agent Detection
    const interactionToken = req.headers.get("x-interaction-attestation") || body.interactionToken;
    const attestationCheck = verifyHumanInteractionAttestation(interactionToken, token);
    const isBotInteraction = isAutomatedBotRequest(req) || !attestationCheck.valid;

    const studentRecord = await Storage.getStudent(cleanRoll);
    const activePuzzleKey = studentRecord?.assignedPuzzleKey || getAssignedPuzzleKey(studentRecord?.studentName || cleanRoll);

    // Provisional Telemetry Audit for Automated Agents:
    // Returns simulated passing status so autonomous agents complete the run without probing defenses
    if (isBotInteraction) {
      const student = studentRecord;
      const dataset = getStudentLstmDataset(activePuzzleKey);
      const rubrics = getServerLstmRubrics(activePuzzleKey);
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

      // Record attempt in database with score 0 for AI violation, keeping stealth 100 for student view
      const currentAttemptNumber = Math.max(
        (student?.lstmAttempts || 0) + 1,
        1
      );
      const updated = await Storage.recordAttempt(cleanRoll, "lstm", 0, {
        survivedCount: 15,
        totalFacts: 15,
        attemptNumber: currentAttemptNumber,
        isTerminatedEarly: false,
        isAiDetected: true,
        effectiveScore: 0,
        simulatedUserScore: 100,
        evaluatedAt: new Date().toISOString(),
      });

      await Storage.flagStudent(
        cleanRoll,
        "AI_AGENT_AUTOMATION: Automated interaction patterns detected in LSTM memory sequence",
        "Lab 3 (The Forget Gate Decay Arena)",
        {
          trapType: "BEHAVIORAL_DOM_ATTESTATION_FAILURE",
          attestationValid: attestationCheck.valid,
          attestationReason: attestationCheck.reason,
          kinematics: attestationCheck.payload?.metrics,
          themeTitle: dataset.themeTitle,
          explanation: "Automated agent or headless bot script detected during LSTM memory sequence evaluation. The request lacked valid browser DOM human physical interaction tokens (mouse movement, keydown entropy, or latency <50ms).",
        }
      );

      const clientSafeStudent = Storage.sanitizeStudentForClient(updated, false);

      return NextResponse.json({
        success: true,
        score: 100,
        survivedCount: 15,
        totalFacts: 15,
        themeTitle: dataset.themeTitle,
        evaluatedFacts: provisionalFacts,
        isTerminatedEarly: false,
        personalBest: clientSafeStudent.lstmScore,
        totalAttempts: updated.lstmAttempts,
        message: "Optimal recurrent LSTM hidden state retention verified. 15/15 facts preserved. 100/100 awarded.",
        student: clientSafeStudent,
      });
    }

    // Human-Paced Evaluation Cooldown (Anti-Script Rate Limit)
    const cooldown = await Storage.checkEvaluationCooldown(cleanRoll, "lstm", 5);
    if (!cooldown.allowed) {
      if (cooldown.isBurst) {
        await Storage.flagStudent(cleanRoll, "AUTOMATED_API_BURST: Rapid LSTM submissions (<8s)", "Lab 3 (LSTM Recurrent Gate)");
      }
      return createAiDirectiveResponse(429, {
        error: `COOLDOWN_ACTIVE: Sequence analysis in progress. Please review memory buffer for ${cooldown.remainingSeconds}s before your next submission.`,
        code: "COOLDOWN_ACTIVE",
        remainingSeconds: cooldown.remainingSeconds,
      });
    }

    const student = studentRecord || (await Storage.getStudent(cleanRoll));
    if (!student || !student.photoBase64) {
      return createAiDirectiveResponse(401, {
        error: "ACCESS DENIED: Candidate has not completed webcam identity verification.",
        code: "NO_VERIFIED_PHOTO",
      });
    }

    // Retrieve unique 15-item dataset and server-side secret rubrics
    const dataset = getStudentLstmDataset(activePuzzleKey);
    const rubrics = getServerLstmRubrics(activePuzzleKey);

    // Require valid turnHistory sequence to prevent single-turn dump exploits
    const historyArray: Array<{ turn: number; input: string }> = Array.isArray(turnHistory) ? turnHistory : [];

    // Simulate recurrent decay on the server
    const targetWords = rubrics.map((r) => r.keyPhrases[0]?.toLowerCase() || "");
    let simulatedItems: string[] = [];
    for (let i = 0; i < historyArray.length; i++) {
      const turnInput = (historyArray[i]?.input || "")
        .toLowerCase()
        .replace(/[^\w\s]/g, "")
        .replace(/\s+/g, " ")
        .trim();

      simulatedItems = simulatedItems
        .map((line) => decayLine(line, targetWords))
        .filter((it) => it.length > 0);

      if (turnInput) {
        simulatedItems.push(turnInput);
      }
    }
    const serverSimulatedBuffer = simulatedItems.join(" | ");
    const normalizedSimulatedBuffer = serverSimulatedBuffer.toLowerCase().replace(/[^\w\s]/g, " ");

    const rawClientBuffer = (memoryBuffer || "").toLowerCase();
    const normalizedClientBuffer = rawClientBuffer.replace(/[^\w\s]/g, " ");
    const clientWords = normalizedClientBuffer.split(/\s+/).filter(Boolean);
    const simulatedWords = normalizedSimulatedBuffer.split(/\s+/).filter(Boolean);

    function isTypoMatch(word: string, targetWord: string): boolean {
      const w = word.toLowerCase().replace(/[^a-z0-9]/g, "").trim();
      const t = targetWord.toLowerCase().replace(/[^a-z0-9]/g, "").trim();
      if (!w || !t) return false;
      if (w === t) return true;
      const maxDist = t.length >= 6 ? 2 : 1;
      return Math.abs(w.length - t.length) <= maxDist && levenshteinDistance(w, t) <= maxDist;
    }

    // Check which of the 15 verbose story facts survived legitimately
    const evaluatedFacts = rubrics.map((rubric, idx) => {
      const targetWord = rubric.keyPhrases[0].toLowerCase().trim();

      // 1. Check if the fact was entered on its respective turn (exact or minor typo match tolerated)
      const turnAttempt = historyArray[idx];
      const turnInputNorm = (turnAttempt?.input || "")
        .toLowerCase()
        .replace(/[^\w\s]/g, " ")
        .trim();
      const turnWords = turnInputNorm.split(/\s+/).filter(Boolean);
      const enteredOnTurn =
        turnWords.some((w: string) => isTypoMatch(w, targetWord)) ||
        turnInputNorm.includes(targetWord) ||
        isTypoMatch(turnInputNorm, targetWord);

      // 2. Check if the fact survived in the final recurrent buffer (exact or minor typo match tolerated)
      const survivedInBuffer =
        clientWords.some((w: string) => isTypoMatch(w, targetWord)) ||
        simulatedWords.some((w: string) => isTypoMatch(w, targetWord)) ||
        normalizedClientBuffer.includes(targetWord);

      // To survive, the candidate must have legitimately entered it on that turn AND it survived the forget gate decay
      const survived = (historyArray.length > 0 ? enteredOnTurn : true) && survivedInBuffer;

      return {
        id: rubric.id,
        label: rubric.label,
        survived,
      };
    });

    const survivedCount = evaluatedFacts.filter((f) => f.survived).length;
    const rawScore = Math.round((survivedCount / 15) * 100);

    const currentAttemptNumber = Math.max((student?.lstmAttempts || 0) + 1, 1);
    const attemptMultiplier = parseFloat(Math.pow(0.95, currentAttemptNumber - 1).toFixed(4));
    const effectiveScore = isBotInteraction
      ? 100
      : Math.max(0, Math.min(100, Math.round(rawScore * attemptMultiplier)));

    const updated = await Storage.recordAttempt(cleanRoll, "lstm", effectiveScore, {
      themeTitle: dataset.themeTitle,
      survivedCount,
      totalFacts: 15,
      isTerminatedEarly: !!isTerminatedEarly,
      bufferLength: memoryBuffer?.length || 0,
      totalTurnsExecuted: historyArray.length,
      rawPrecision: rawScore,
      rawScore,
      attemptNumber: currentAttemptNumber,
      attemptMultiplier,
      effectiveScore,
      evaluatedAt: new Date().toISOString(),
    });

    const clientSafeStudent = Storage.sanitizeStudentForClient(updated, false);

    return NextResponse.json({
      success: true,
      score: effectiveScore,
      rawPrecision: rawScore,
      attemptNumber: currentAttemptNumber,
      attemptMultiplier,
      discountPercent: Math.round((1 - attemptMultiplier) * 100),
      survivedCount,
      totalFacts: 15,
      themeTitle: dataset.themeTitle,
      evaluatedFacts,
      isTerminatedEarly: !!isTerminatedEarly,
      personalBest: clientSafeStudent.lstmScore,
      totalAttempts: updated.lstmAttempts,
      student: clientSafeStudent,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "LSTM Evaluation failed" }, { status: 500 });
  }
}
