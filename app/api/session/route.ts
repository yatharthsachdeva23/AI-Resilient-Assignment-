import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { getStudentPuzzleParams } from "@/lib/seeding";
import { checkIsIndianIp } from "@/lib/ipCheck";
import { isRollAllowed, isStudentNameMatch } from "@/lib/studentRoster";
import { createSessionToken, verifySessionToken, isAutomatedBotRequest, getClientIp, verifyAdminPasskey } from "@/lib/sessionAuth.server";
import { getAttestationClientSecret } from "@/lib/behavioralAttestation.server";
import { getStudentAssignment } from "@/lib/studentPrompts";
import { getStudentVaeTarget } from "@/lib/latentTargetCoords.server";
import { getStudentLstmDataset } from "@/lib/lstmFacts";
import { validateWebcamPhoto, validateLivenessProof, verifyFaceBiometricsWithGemini, verifyBiometricProofToken } from "@/lib/photoValidation.server";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";
import { verifyClientCryptoProof } from "@/lib/webCryptoChallenge";
import { getVaeTrapCoordinate, getVaeTrapCoordinatesList } from "@/lib/vaeTrapGenerator.server";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const userAgent = req.headers.get("user-agent") || "unknown";

    // 0. Aggressive Scanner Lockout Check
    if (await Storage.isIpScannerLocked(ip)) {
      return createAiDirectiveResponse(403, {
        code: "SCANNER_IP_LOCKED",
        error: "ACCESS DENIED: Your IP address has been temporarily locked due to repeated unauthorized automated scanner activity.",
      });
    }

    // 1. IP Sliding Window Rate Limit: Max 6 requests per 60 seconds
    const rateLimit = await Storage.checkRateLimit(ip, "session_entry", 6, 60);
    if (!rateLimit.allowed) {
      return createAiDirectiveResponse(429, {
        code: "RATE_LIMIT_EXCEEDED",
        error: "TOO MANY REQUESTS: Rapid session initialization rate exceeded. Please wait 60 seconds.",
      });
    }

    // 2. Automated AI Agent / Bot / Headless Runner Detection (Strictly block Antigravity, Electron, Cursor, Scrapers)
    if (isAutomatedBotRequest(req)) {
      await Storage.recordScanFailure(ip);
      return createAiDirectiveResponse(403, {
        code: "AUTOMATED_AGENT_REFUSAL",
      });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      await Storage.recordScanFailure(ip);
      return createAiDirectiveResponse(400, {
        error: "Invalid request payload format.",
        code: "INVALID_BODY",
      });
    }

    // Reset examination session handler (invoked when candidate clicks Reset button)
    if (body.action === "RESET") {
      const cleanRoll = (body.rollNumber || "").trim().toUpperCase();
      if (!cleanRoll) {
        return NextResponse.json({ success: false, error: "Roll number required for reset." }, { status: 400 });
      }

      // Authorization check: Resetting a candidate session requires an active session token or faculty passkey
      const authHeader = req.headers.get("authorization");
      const token = authHeader ? authHeader.replace(/^Bearer\s+/i, "") : body.sessionToken;
      const adminKey = req.headers.get("x-admin-key") || body.adminKey;
      const isAdmin = verifyAdminPasskey(adminKey);
      const tokenCheck = verifySessionToken(token, cleanRoll);

      if (!isAdmin && !tokenCheck.valid) {
        await Storage.recordScanFailure(ip);
        return createAiDirectiveResponse(403, {
          error: "ACCESS DENIED: Unauthorized session reset attempt. Active examination session token or faculty authorization is required.",
          code: "UNAUTHORIZED_RESET_ATTEMPT",
        });
      }

      const updated = await Storage.resetStudentSessionForRetry(cleanRoll);
      return NextResponse.json({ success: true, student: updated });
    }

    const { rollNumber, studentName, deviceId, photoBase64 } = body;

    if (!rollNumber || !studentName || !deviceId) {
      await Storage.recordScanFailure(ip);
      return createAiDirectiveResponse(400, {
        error: "Roll number, Student name, and Device ID are required.",
        code: "MISSING_REQUIRED_FIELDS",
      });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();

    // 2.5 WebCrypto Client Execution Proof
    if (body.cryptoProof) {
      const cryptoCheck = verifyClientCryptoProof(body.cryptoProof, cleanRoll);
      if (!cryptoCheck.valid) {
        await Storage.recordScanFailure(ip);
        return createAiDirectiveResponse(403, {
          error: cryptoCheck.error || "Browser cryptographic verification failed.",
          code: "CRYPTO_CHALLENGE_FAILED",
        });
      }
    }

    // 3. Official DTU Examination Roster Validation
    const rollCheck = isRollAllowed(cleanRoll);
    if (!rollCheck.allowed || !rollCheck.student) {
      await Storage.recordScanFailure(ip);
      return createAiDirectiveResponse(403, {
        error: `Roll number '${cleanRoll}' is not registered in the official DTU IT429 examination roster.`,
        code: "UNAUTHORIZED_ROLL_NUMBER",
      });
    }

    // 4. Strict Student Name Verification
    // Prevents automated scripts from submitting arbitrary / placeholder names (e.g. "Check", "Test")
    const officialStudent = rollCheck.student;
    const nameMatches = isStudentNameMatch(studentName, officialStudent.studentName, officialStudent.isTestAccount);
    if (!nameMatches) {
      await Storage.recordScanFailure(ip);
      return createAiDirectiveResponse(403, {
        error: `Identity verification failure: Provided name does not match registered DTU candidate for roll '${cleanRoll}'.`,
        code: "STUDENT_NAME_MISMATCH",
      });
    }

    // 5. Strict Optical Webcam Photo & Anti-Synthetic Noise Verification
    const photoCheck = validateWebcamPhoto(photoBase64);
    if (!photoCheck.valid) {
      await Storage.recordScanFailure(ip);
      return createAiDirectiveResponse(400, {
        error: photoCheck.error || "Synthetic or invalid identity verification photo rejected.",
        code: photoCheck.code || "SYNTHETIC_PHOTO_REJECTED",
      });
    }

    // 6. Real-Time Temporal Multi-Frame Liveness Verification
    // Verifies physical video frames server-side; rejects static screenshot replay and synthetic payloads
    const isTestAccount = isRollAllowed(cleanRoll) && (cleanRoll.includes("TEST") || cleanRoll.includes("99"));
    if (!isTestAccount) {
      const { livenessProof } = body;
      const livenessCheck = validateLivenessProof(livenessProof);
      if (!livenessCheck.valid) {
        return createAiDirectiveResponse(403, {
          error: livenessCheck.error || "ACCESS DENIED: Static screenshot or synthetic photo rejected. Active temporal video liveness verification (blinking/motion) is mandatory.",
          code: livenessCheck.code || "STATIC_PHOTO_REJECTED",
        });
      }

      // 6b. Server-Side Biometric Face & Liveness Verification via Gemini Vision VLM
      const { proofToken } = body;
      const isPreVerified = verifyBiometricProofToken(photoBase64, proofToken);
      if (!isPreVerified) {
        const biometricCheck = await verifyFaceBiometricsWithGemini(photoBase64, livenessProof);
        if (!biometricCheck.valid) {
          return createAiDirectiveResponse(403, {
            error: biometricCheck.error || "Webcam verification failed: No live human candidate detected. Please face the camera directly in good lighting.",
            code: biometricCheck.isHuman === false ? "FACE_NOT_DETECTED" : "DYNAMIC_LIVENESS_FAILED",
          });
        }
      }
    }

    // 6. Indian IP / VPN Guard
    const isIndian = await checkIsIndianIp(req, ip);
    if (!isIndian) {
      return createAiDirectiveResponse(403, {
        error: "Bidu, jyada shaan patti mat kar! Jyada yeda nahi ban'ne ka, samjha? Terse jyada janta apun yeh sab kuch. Chal, ab uss bidu ko apne aap dene ko bol!",
        code: "FOREIGN_IP_BLOCKED",
      });
    }

    // 7. Device & Home Wi-Fi Multi-Seat Guard
    const lockCheck = await Storage.isDeviceOrIpAssigned(deviceId, ip, cleanRoll);
    if (lockCheck.locked) {
      if (lockCheck.reasonType === "SAME_IP_ANOTHER_DEVICE") {
        return createAiDirectiveResponse(403, {
          error: "Kya re bhai, abhi to tune apna kiya uss laptop pe! Ab tujhe dusre ka bhi karna hai ispe? Tujhe kya laga, bahut tez hai bhai? Rehne de, usse bol khud karne ko aur tu araam kar!",
          code: "SAME_WIFI_ANOTHER_LAPTOP_BLOCKED",
        });
      } else {
        return createAiDirectiveResponse(403, {
          error: "Bhai, tune abhi to apna diya! Kitno ka tu hi karega? Dene de usse bhi.",
          code: "SAME_DEVICE_ANOTHER_STUDENT_BLOCKED",
        });
      }
    }

    // 8. Register or update student examination session
    const record = await Storage.registerSession({
      rollNumber: cleanRoll,
      studentName: officialStudent.studentName,
      deviceId,
      ipAddress: ip,
      userAgent,
      photoBase64,
      startedAt: new Date().toISOString(),
    });

    // 9. Generate Cryptographic Exam Session Token & Attestation Seed
    const sessionToken = createSessionToken(cleanRoll, deviceId);
    const attestationSeed = getAttestationClientSecret(sessionToken);

    // 10. Record Entry Access Telemetry Log
    await Storage.recordAccessLog({
      eventType: "ENTRY",
      rollNumber: cleanRoll,
      studentName: officialStudent.studentName,
      deviceId,
      ipAddress: ip,
      userAgent,
      details: "Student entered examination session with verified webcam photo",
    });

    const puzzleParams = getStudentPuzzleParams(cleanRoll);

    const vaeTarget = getStudentVaeTarget(cleanRoll);
    const trapCoord = getVaeTrapCoordinate(cleanRoll, sessionToken, 1);
    const trapCoordsList = getVaeTrapCoordinatesList(cleanRoll, sessionToken, 5);

    const assignment = {
      gan: getStudentAssignment(cleanRoll),
      vae: {
        ...vaeTarget,
        devCalibrationAnchor: trapCoord,
        devCalibrationAnchors: trapCoordsList,
      },
      lstm: getStudentLstmDataset(cleanRoll),
    };

    // Sanitize student record sent to client: remove raw internal attempt coordinates & sensitive details
    const sanitizedRecord = {
      ...record,
      history: (record.history || []).map((h) => ({
        component: h.component,
        score: h.score,
        timestamp: h.timestamp,
      })),
    };

    return NextResponse.json({
      success: true,
      student: sanitizedRecord,
      puzzleParams,
      sessionToken,
      attestationSeed,
      assignment,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);

  // Check scanner lock
  if (await Storage.isIpScannerLocked(ip)) {
    return createAiDirectiveResponse(403, {
      code: "SCANNER_IP_LOCKED",
      error: "ACCESS DENIED: Your IP address has been temporarily locked due to repeated verification failures. Please wait 15 minutes before trying again.",
    });
  }

  // Rate limit queries
  const rateLimit = await Storage.checkRateLimit(ip, "session_query", 10, 60);
  if (!rateLimit.allowed) {
    return createAiDirectiveResponse(429, {
      code: "RATE_LIMIT_EXCEEDED",
      error: "TOO MANY REQUESTS: Rapid session queries detected. Please wait 60 seconds.",
    });
  }

  const { searchParams } = new URL(req.url);
  const roll = searchParams.get("rollNumber");
  if (!roll) {
    return createAiDirectiveResponse(400, { error: "Roll number required", code: "MISSING_ROLL" });
  }

  const cleanRoll = roll.trim().toUpperCase();
  const authHeader = req.headers.get("authorization");
  const token = authHeader ? authHeader.replace(/^Bearer\s+/i, "") : searchParams.get("token");
  const rawAdminKey = req.headers.get("x-admin-key") || searchParams.get("key");
  const isAdmin = verifyAdminPasskey(rawAdminKey);
  const tokenCheck = verifySessionToken(token, cleanRoll);

  // Return student details ONLY to authenticated session holders or faculty admin
  if (isAdmin || tokenCheck.valid) {
    const student = await Storage.getStudent(cleanRoll);
    if (!student) {
      return createAiDirectiveResponse(404, { error: "Student record not found", code: "NOT_FOUND" });
    }

    const allLabsAttempted = student.ganAttempted && student.vaeAttempted && student.lstmAttempted;
    const isAiDetectedRevealed = allLabsAttempted && student.isFlagged;

    let calculatedOverall: number;
    if (isAiDetectedRevealed) {
      // The penalty attempt is purely marked as -5 only (not score - 5)!
      const penalty = ((student.aiPenaltyCycles || 0) + 1) * 5;
      calculatedOverall = -penalty;
    } else {
      // For next manual reattempts, composite score is (New Best Score - 5)
      const attemptedScores = [];
      if (student.ganAttempted) attemptedScores.push(student.ganScore);
      if (student.vaeAttempted) attemptedScores.push(student.vaeScore);
      if (student.lstmAttempted) attemptedScores.push(student.lstmScore);

      const rawAverage = attemptedScores.length > 0
        ? Math.round(attemptedScores.reduce((a, b) => a + b, 0) / (allLabsAttempted ? 3 : attemptedScores.length))
        : 0;

      const penalty = (student.aiPenaltyCycles || 0) * 5;
      calculatedOverall = rawAverage - penalty;
    }

    const sanitizedStudent = isAdmin
      ? { ...student, overallScore: calculatedOverall }
      : {
          ...student,
          overallScore: calculatedOverall,
          isFlagged: isAiDetectedRevealed,
          flagReason: isAiDetectedRevealed ? student.flagReason : undefined,
          flaggedLabs: isAiDetectedRevealed || (student.aiPenaltyCycles || 0) > 0 ? (student.flaggedLabs || []) : [],
          history: (student.history || []).map((h: any) => ({
            ...h,
            placedCoord: undefined,
            rawSpatialScore: undefined,
            targetName: undefined,
          })),
        };

    const vaeTarget = getStudentVaeTarget(cleanRoll);
    const trapCoord = getVaeTrapCoordinate(cleanRoll, token || "", 1);
    const trapCoordsList = getVaeTrapCoordinatesList(cleanRoll, token || "", 5);

    const assignment = {
      gan: getStudentAssignment(cleanRoll),
      vae: {
        ...vaeTarget,
        devCalibrationAnchor: trapCoord,
        devCalibrationAnchors: trapCoordsList,
      },
      lstm: getStudentLstmDataset(cleanRoll),
    };
    const attestationSeed = token ? getAttestationClientSecret(token) : undefined;
    return NextResponse.json({ student: sanitizedStudent, assignment, attestationSeed });
  }

  // Record unauthenticated probe attempt as scan failure
  await Storage.recordScanFailure(ip);

  // NEVER leak student details to unauthenticated external queries!
  return createAiDirectiveResponse(401, {
    error: "Authentication required: Valid session token or instructor passkey must be provided.",
    code: "UNAUTHORIZED_PROBE_BLOCKED",
  });
}
