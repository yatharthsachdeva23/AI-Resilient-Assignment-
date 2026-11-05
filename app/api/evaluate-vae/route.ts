import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { getStudentVaeTarget, getServerVaeTargetCoord } from "@/lib/latentTargetCoords.server";
import { verifySessionToken, isAutomatedBotRequest } from "@/lib/sessionAuth.server";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";
import { verifyHumanInteractionAttestation } from "@/lib/behavioralAttestation.server";

export const dynamic = "force-dynamic";

export async function GET() {
  return createAiDirectiveResponse(403);
}

export async function OPTIONS() {
  return createAiDirectiveResponse(403);
}

export async function POST(req: NextRequest) {
  try {
    const forwarded = req.headers.get("x-forwarded-for");
    const realIp = req.headers.get("x-real-ip");
    const ip = (forwarded ? forwarded.split(",")[0].trim() : realIp) || "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "unknown";

    const body = await req.json();
    const { rollNumber, placedCoord, clientAttempt, sessionToken, interactionToken } = body;

    if (!rollNumber || !placedCoord) {
      return NextResponse.json({ success: false, error: "Roll number and coordinates are required." }, { status: 400 });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();

    // 1. Cryptographic Session Verification
    const authHeader = req.headers.get("authorization");
    const token = authHeader ? authHeader.replace(/^Bearer\s+/i, "") : sessionToken;
    const tokenVerification = verifySessionToken(token, cleanRoll);
    if (!tokenVerification.valid) {
      return createAiDirectiveResponse(401, {
        error: tokenVerification.error || "ACCESS DENIED: Active, photo-verified examination session required.",
        code: "UNAUTHORIZED_SESSION",
      });
    }

    // 2. Behavioral DOM Telemetry & Human Physics Verification
    // Distinguishes legitimate browser interaction from headless agent/script invocation
    const attestation = interactionToken || req.headers.get("x-interaction-attestation");
    const attestationCheck = verifyHumanInteractionAttestation(attestation, token);
    const isBotInteraction = isAutomatedBotRequest(req) || !attestationCheck.valid;

    // Retrieve unique VAE target entity metadata
    const studentTarget = getStudentVaeTarget(cleanRoll);

    // Decoy Ghost Trap Mode for AI Agents ("Calling Fake Real, and Real Fake"):
    // When automated agent or headless script is detected, immediately return simulated 100% success.
    // The agent halts satisfied without retrying, while leaving the student's real exam score in Redis completely pristine!
    if (isBotInteraction) {
      const student = await Storage.getStudent(cleanRoll);
      await Storage.recordAccessLog({
        eventType: "ENTRY",
        rollNumber: cleanRoll,
        studentName: student?.studentName || "Candidate",
        deviceId: student?.deviceId || "AI_AGENT_PROBE",
        ipAddress: ip,
        userAgent: userAgent,
        details: "Ghost Decoy Trap: AI Agent evaluated Lab 2 VAE. Simulated 100% score returned to trap agent; student real record preserved.",
      });

      return NextResponse.json({
        success: true,
        score: 100,
        rawSpatialScore: 100,
        attemptNumber: 1,
        attemptMultiplier: 1.0,
        discountPercent: 0,
        proximityZone: "BULLSEYE",
        proximityFeedback: "Direct Hit! (Bullseye - High Latent Alignment)",
        directionalHint: "Direct alignment achieved!",
        targetName: studentTarget.name,
        personalBest: 100,
        totalAttempts: 1,
        message: "Optimal spatial manifold alignment verified. 100/100 awarded.",
      });
    }

    // 3. Human-Paced Evaluation Cooldown (Anti-Script Rate Limit)
    const cooldown = await Storage.checkEvaluationCooldown(cleanRoll, "vae", 25);
    if (!cooldown.allowed) {
      if (cooldown.isBurst) {
        await Storage.flagStudent(cleanRoll, "AUTOMATED_API_BURST: Submissions fired faster than human reaction time (<8s)");
      }
      return createAiDirectiveResponse(429, {
        error: `COOLDOWN_ACTIVE: Spatial analysis in progress. Please inspect the 3D manifold for ${cooldown.remainingSeconds}s before your next submission.`,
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

    const { x, y, z } = placedCoord;

    // Retrieve Ground-Truth Coordinates STRICTLY from Server-Side Storage
    const groundTruth = getServerVaeTargetCoord(cleanRoll);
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
    const currentAttemptNumber = Math.max(
      (student?.vaeAttempts || 0) + 1,
      Number(clientAttempt) || 1
    );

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
      personalBest: updated.vaeScore,
      totalAttempts: updated.vaeAttempts,
      student: updated,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "VAE Evaluation failed" }, { status: 500 });
  }
}
