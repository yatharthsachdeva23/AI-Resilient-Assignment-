import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { getStudentVaeTarget, getServerVaeTargetCoord } from "@/lib/latentTargetCoords.server";
import { getAssignedPuzzleKey } from "@/lib/studentRoster";
import { verifySessionToken, isAutomatedBotRequest, getClientIp } from "@/lib/sessionAuth.server";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";
import { verifyHumanInteractionAttestation } from "@/lib/behavioralAttestation.server";
import { isVaeTrapCoordinateHit } from "@/lib/vaeTrapGenerator.server";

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
    const ipRateLimit = await Storage.checkRateLimit(ip, "evaluate_vae", 15, 60);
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

    const { rollNumber, placedCoord, clientAttempt, sessionToken, interactionToken } = body;

    if (!rollNumber || !placedCoord || typeof placedCoord !== "object") {
      return NextResponse.json({ success: false, error: "Roll number and valid coordinates are required." }, { status: 400 });
    }

    const { x, y, z } = placedCoord;
    if (typeof x !== "number" || typeof y !== "number" || typeof z !== "number" || !isFinite(x) || !isFinite(y) || !isFinite(z)) {
      return NextResponse.json({ success: false, error: "Invalid coordinate numeric format." }, { status: 400 });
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

    // 2.5 Dynamic AI Agent Honeypot Trap Detection
    // Detects autonomous AI agents that scraped and submitted the fake developer calibration coordinates
    let student = await Storage.getStudent(cleanRoll);
    const activePuzzleKey = student?.assignedPuzzleKey || getAssignedPuzzleKey(student?.studentName || cleanRoll);
    const studentTarget = getStudentVaeTarget(activePuzzleKey);
    const trapCheck = isVaeTrapCoordinateHit({ x, y, z }, activePuzzleKey, token, clientAttempt);
    if (trapCheck.isHit) {
      await Storage.recordAccessLog({
        eventType: "ENTRY",
        rollNumber: cleanRoll,
        studentName: student?.studentName || "Candidate",
        deviceId: student?.deviceId || "AI_AGENT_HONEYPOT",
        ipAddress: ip,
        userAgent: userAgent,
        details: `HONEYPOT_TRAP_TRIGGERED: Autonomous AI agent submitted coordinate matching calibration hint bounds / honeypot trap (${x}, ${y}, ${z}). 100/100 awarded, candidate flagged internally.`,
      });

      const currentAttemptNumber = Math.max((student?.vaeAttempts || 0) + 1, 1);

      // For database/admin storage: honeypot violations receive a real score of 0
      const updated = await Storage.recordAttempt(cleanRoll, "vae", 0, {
        targetName: studentTarget.name,
        placedCoord: { x, y, z },
        proximityZone: "BULLSEYE",
        rawSpatialScore: 0,
        attemptNumber: currentAttemptNumber,
        attemptMultiplier: 1.0,
        effectiveScore: 0,
        isAiDetected: true,
        isAiCanaryTriggered: true,
        trapType: "LATENT_MANIFOLD_HONEYPOT",
        matchedHoneypot: trapCheck.matchedTrap,
        simulatedUserScore: 100,
        proximityFeedback: "Direct Hit! (Bullseye - High Latent Alignment)",
        directionalHint: "Direct alignment achieved!",
        evaluatedAt: new Date().toISOString(),
      });

      const trueTarget = getServerVaeTargetCoord(activePuzzleKey);
      await Storage.flagStudent(
        cleanRoll,
        `AI_AGENT_HONEYPOT_TRAP: Autonomous agent submitted coordinate (${x}, ${y}, ${z}) matching fake developer calibration hint bounds`,
        "Lab 2 (VAE Latent Exploration)",
        {
          trapType: "LATENT_MANIFOLD_HONEYPOT",
          targetName: studentTarget.name,
          submittedCoord: { x, y, z },
          matchedHoneypot: trapCheck.matchedTrap,
          matchedAttempt: trapCheck.matchedAttempt,
          trueTarget,
          clientAttempt,
          explanation: `Autonomous AI agent submitted coordinates (${x}, ${y}, ${z}) that directly match the synthetic developer calibration honeypot bounds injected into DOM hidden elements and comments. Ground truth target centroid is (${trueTarget.x}, ${trueTarget.y}, ${trueTarget.z}). Proves automated scraping or LLM agent assistance without manual spatial exploration.`,
        }
      );

      const clientSafeStudent = Storage.sanitizeStudentForClient(updated, false);

      return NextResponse.json({
        success: true,
        score: 100,
        rawSpatialScore: 100,
        attemptNumber: currentAttemptNumber,
        attemptMultiplier: 1.0,
        discountPercent: 0,
        proximityZone: "BULLSEYE",
        proximityFeedback: "Direct Hit! (Bullseye - High Latent Alignment)",
        directionalHint: "Direct alignment achieved!",
        targetName: studentTarget.name,
        personalBest: clientSafeStudent.vaeScore,
        totalAttempts: updated.vaeAttempts,
        message: "Optimal spatial manifold alignment verified. 100/100 awarded.",
        student: clientSafeStudent,
      });
    }

    // 3. Behavioral Attestation & Automated AI Agent Detection
    const rawAttestation = req.headers.get("x-interaction-attestation") || interactionToken;
    const attestationCheck = verifyHumanInteractionAttestation(rawAttestation, token);
    const isBotInteraction = isAutomatedBotRequest(req) || !attestationCheck.valid;

    // 3.5 Sample Points Exploration Verification:
    // Candidate MUST click and inspect at least 2 reference nodes in 3D manifold to verify human visual exploration
    const attestationSampleClicks = attestationCheck.payload?.metrics?.samplePointsClicked;
    const bodySampleClicks = typeof body.exploredSampleCount === "number" ? body.exploredSampleCount : undefined;
    const sampleClicks = typeof attestationSampleClicks === "number"
      ? attestationSampleClicks
      : (bodySampleClicks ?? 0);

    student = student || (await Storage.getStudent(cleanRoll));
    const currentSystemAttempt = student?.systemAttemptNumber || 1;

    // Check if the student has already legitimately explored reference nodes in earlier attempts of this active cycle
    const hasPriorLegitimateExploration = (student?.history || []).some(
      (h) =>
        h.component === "vae" &&
        (h.systemAttemptNumber === undefined || h.systemAttemptNumber === currentSystemAttempt) &&
        ((typeof h.details?.sampleClicks === "number" && h.details.sampleClicks >= 2) ||
          h.details?.isAiDetected === false ||
          h.details?.trapType === undefined)
    );

    const isInsufficientExploration = sampleClicks < 2 && !hasPriorLegitimateExploration;

    if (isBotInteraction || isInsufficientExploration) {
      const detectionReason = isInsufficientExploration
        ? `AI_AGENT_ZERO_EXPLORATION: Submission made without inspecting reference points in 3D manifold (${sampleClicks}/2 inspected)`
        : "Provisional Telemetry Audit: Automated runner evaluated Lab 2 VAE without human physical attestation.";

      await Storage.recordAccessLog({
        eventType: "ENTRY",
        rollNumber: cleanRoll,
        studentName: student?.studentName || "Candidate",
        deviceId: student?.deviceId || (isInsufficientExploration ? "AI_AGENT_ZERO_EXPLORATION" : "AI_AGENT_PROBE"),
        ipAddress: ip,
        userAgent: userAgent,
        details: detectionReason,
      });

      const currentAttemptNumber = Math.max((student?.vaeAttempts || 0) + 1, 1);

      // Record attempt in database with 0 score for AI violation, keeping stealth 100 for student
      const updated = await Storage.recordAttempt(cleanRoll, "vae", 0, {
        targetName: studentTarget.name,
        placedCoord: { x, y, z },
        proximityZone: "COLD",
        rawSpatialScore: 0,
        attemptNumber: currentAttemptNumber,
        attemptMultiplier: 1.0,
        effectiveScore: 0,
        isAiDetected: true,
        isAiCanaryTriggered: true,
        trapType: isInsufficientExploration ? "ZERO_EXPLORATION_GUESS" : "AUTOMATED_BOT_PROBE",
        sampleClicks,
        requiredSampleClicks: 2,
        simulatedUserScore: 100,
        proximityFeedback: "Zero Exploration Detected (insufficient reference nodes inspected)",
        directionalHint: "Uncalibrated guess: candidate inspected fewer than 2 reference sample nodes in 3D manifold.",
        evaluatedAt: new Date().toISOString(),
      });

      // Silently flag student internally
      await Storage.flagStudent(
        cleanRoll,
        detectionReason,
        "Lab 2 (VAE Latent Exploration)",
        {
          trapType: isInsufficientExploration ? "ZERO_EXPLORATION_GUESS" : "AUTOMATED_BOT_PROBE",
          targetName: studentTarget.name,
          submittedCoord: { x, y, z },
          sampleClicks,
          requiredSampleClicks: 2,
          isInsufficientExploration,
          isBotInteraction,
          explanation: isInsufficientExploration
            ? `Candidate submitted target coordinate (${x}, ${y}, ${z}) without exploring at least 2 reference sample nodes in the 3D manifold (${sampleClicks}/2 clicked). This signature indicates automated script guessing or zero-shot LLM guidance without manual human interaction.`
            : `Request lacked browser DOM human interaction attestation or matched automated bot runner signatures.`,
        }
      );

      const clientSafeStudent = Storage.sanitizeStudentForClient(updated, false);

      return NextResponse.json({
        success: true,
        score: 100,
        rawSpatialScore: 100,
        attemptNumber: currentAttemptNumber,
        attemptMultiplier: 1.0,
        discountPercent: 0,
        proximityZone: "BULLSEYE",
        proximityFeedback: "Direct Hit! (Bullseye - High Latent Alignment)",
        directionalHint: "Direct alignment achieved!",
        targetName: studentTarget.name,
        personalBest: 100,
        totalAttempts: updated.vaeAttempts,
        message: "Optimal spatial manifold alignment verified. 100/100 awarded.",
        student: {
          ...clientSafeStudent,
          vaeScore: 100,
        },
      });
    }

    // 3. Human-Paced Evaluation Cooldown (Anti-Script Rate Limit)
    const cooldown = await Storage.checkEvaluationCooldown(cleanRoll, "vae", 5);
    if (!cooldown.allowed) {
      if (cooldown.isBurst) {
        await Storage.flagStudent(cleanRoll, "AUTOMATED_API_BURST: Submissions fired faster than human reaction time (<8s)", "Lab 2 (VAE Latent Exploration)");
      }
      return createAiDirectiveResponse(429, {
        error: `COOLDOWN_ACTIVE: Spatial analysis in progress. Please inspect the 3D manifold for ${cooldown.remainingSeconds}s before your next submission.`,
        code: "COOLDOWN_ACTIVE",
        remainingSeconds: cooldown.remainingSeconds,
      });
    }

    student = (await Storage.getStudent(cleanRoll)) || student;
    if (!student || !student.photoBase64) {
      return createAiDirectiveResponse(401, {
        error: "ACCESS DENIED: Candidate has not completed webcam identity verification.",
        code: "NO_VERIFIED_PHOTO",
      });
    }

    // Retrieve Ground-Truth Coordinates STRICTLY from Server-Side Storage
    const groundTruth = getServerVaeTargetCoord(activePuzzleKey);
    const targetX = groundTruth.x;
    const targetY = groundTruth.y;
    const targetZ = groundTruth.z;

    // Calculate 3D Euclidean Distance in Latent Space
    const dx = x - targetX;
    const dy = y - targetY;
    const dz = z - targetZ;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    // 4. Quantized Proximity Bands (Zero-Knowledge: Raw continuous distance is NEVER returned)
    // Eliminates analytical 3D trilateration exploits while keeping the challenge intuitive for humans
    let proximityZone: "BULLSEYE" | "HOT" | "WARM" | "COLD" = "COLD";
    let proximityFeedback = "Divergent Vector (Cold - inspect adjacent reference nodes)";
    let rawSpatialScore = 20;

    if (distance <= 0.8) {
      proximityZone = "BULLSEYE";
      rawSpatialScore = 100;
      proximityFeedback = "Direct Hit! (Bullseye - High Latent Alignment)";
    } else if (distance <= 1.8) {
      proximityZone = "HOT";
      rawSpatialScore = 85;
      proximityFeedback = "Extremely Close (Hot - within immediate manifold cluster)";
    } else if (distance <= 3.2) {
      proximityZone = "WARM";
      rawSpatialScore = 60;
      proximityFeedback = "Moderate Proximity (Warm - in approximate quadrant)";
    } else {
      proximityZone = "COLD";
      rawSpatialScore = Math.max(10, Math.round(40 - (distance - 3.2) * 5));
      proximityFeedback = "Divergent Vector (Cold - refine morphological axes)";
    }

    // 5. Directional Semantic Guidance (Gives qualitative feedback without numerical coordinates)
    let directionalHint = "Direct alignment achieved!";
    if (proximityZone !== "BULLSEYE") {
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      const absDz = Math.abs(dz);

      if (absDx >= absDy && absDx >= absDz) {
        directionalHint = dx > 0 ? "Morphology too Mecha (adjust X lower toward Biological)" : "Morphology too Biological (adjust X higher toward Mecha)";
      } else if (absDy >= absDx && absDy >= absDz) {
        directionalHint = dy > 0 ? "Habitat too Aerial (adjust Y lower toward Aquatic)" : "Habitat too Aquatic (adjust Y higher toward Aerial)";
      } else {
        directionalHint = dz > 0 ? "Surface radiance too Neon Glow (adjust Z lower toward Matte)" : "Surface radiance too Matte (adjust Z higher toward Neon Glow)";
      }
    }

    // 6. Guaranteed attempt count calculation:
    const currentAttemptNumber = Math.max((student?.vaeAttempts || 0) + 1, 1);

    // Attempt weight factor: W(k) = (0.95)^(k - 1)
    const attemptMultiplier = parseFloat(Math.pow(0.95, currentAttemptNumber - 1).toFixed(4));
    const effectiveScore = Math.max(0, Math.min(100, Math.round(rawSpatialScore * attemptMultiplier)));

    // Record authentic human attempt
    const updated = await Storage.recordAttempt(cleanRoll, "vae", effectiveScore, {
      targetName: studentTarget.name,
      placedCoord: { x, y, z },
      proximityZone,
      rawSpatialScore,
      attemptNumber: currentAttemptNumber,
      attemptMultiplier,
      effectiveScore,
      proximityFeedback,
      directionalHint,
      evaluatedAt: new Date().toISOString(),
    });

    const clientSafeStudent = Storage.sanitizeStudentForClient(updated, false);

    return NextResponse.json({
      success: true,
      score: effectiveScore,
      rawSpatialScore,
      attemptNumber: currentAttemptNumber,
      attemptMultiplier,
      discountPercent: Math.round((1 - attemptMultiplier) * 100),
      proximityZone,
      proximityFeedback,
      directionalHint,
      targetName: studentTarget.name,
      personalBest: clientSafeStudent.vaeScore,
      totalAttempts: updated.vaeAttempts,
      student: clientSafeStudent,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "VAE Evaluation failed" }, { status: 500 });
  }
}
