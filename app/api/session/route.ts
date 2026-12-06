import { NextRequest, NextResponse } from "next/server";
import { Storage, ERROR_INDEX } from "@/lib/storage";
import { getStudentPuzzleParams } from "@/lib/seeding";
import { checkIsIndianIp } from "@/lib/ipCheck";
import { derivePublicCandidateId, getAssignedPuzzleKey } from "@/lib/studentRoster";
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

async function logSecurityError(
  req: NextRequest,
  errorCodeKey: string,
  errorMessage: string,
  meta?: { rollNumber?: string; studentName?: string; deviceId?: string; photoBase64?: string; additionalDetails?: string }
) {
  try {
    const ip = getClientIp(req);
    const userAgent = req.headers.get("user-agent") || "unknown";
    const natIp =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-real-ip") ||
      req.headers.get("true-client-ip") ||
      ip;

    const errorDef =
      ERROR_INDEX[errorCodeKey] ||
      Object.values(ERROR_INDEX).find((e) => e.id === errorCodeKey) || {
        code: errorCodeKey,
        id: errorCodeKey,
        name: "Security Violation",
        category: "SYSTEM",
        severity: "HIGH",
        description: errorMessage,
      };

    await Storage.recordErrorLog({
      errorCode: errorDef.code,
      errorName: errorDef.name,
      category: errorDef.category,
      severity: errorDef.severity,
      errorMessage,
      rollNumber: meta?.rollNumber,
      studentName: meta?.studentName,
      deviceId: meta?.deviceId,
      clientIp: ip,
      natIp: natIp !== ip ? natIp : undefined,
      userAgent,
      photoBase64: meta?.photoBase64,
      additionalDetails: meta?.additionalDetails,
    });
  } catch (e) {
    console.error("logSecurityError error:", e);
  }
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
      if (!updated) {
        return createAiDirectiveResponse(404, { error: "Student record not found for reset", code: "NOT_FOUND" });
      }
      return NextResponse.json({ success: true, student: Storage.sanitizeStudentForClient(updated, false) });
    }

    const { studentName, deviceId, photoBase64 } = body;

    const cleanName = typeof studentName === "string" ? studentName.trim().replace(/\s+/g, " ") : "";
    if (cleanName.length < 2 || !deviceId) {
      await Storage.recordScanFailure(ip);
      return createAiDirectiveResponse(400, {
        error: "Your display name (at least 2 characters) and Device ID are required.",
        code: "MISSING_REQUIRED_FIELDS",
      });
    }

    const displayNameUpper = cleanName.toUpperCase();
    const candidateId = derivePublicCandidateId(displayNameUpper, deviceId);
    const assignedPuzzleKey = getAssignedPuzzleKey(displayNameUpper);
    const cleanRoll = candidateId;

    // 2.5 WebCrypto Client Execution Proof
    if (body.cryptoProof) {
      const cryptoCheck = verifyClientCryptoProof(body.cryptoProof, displayNameUpper);
      if (!cryptoCheck.valid) {
        await Storage.recordScanFailure(ip);
        const err = cryptoCheck.error || "Browser cryptographic verification failed.";
        await logSecurityError(req, "ERR-09", err, { rollNumber: cleanRoll, studentName: displayNameUpper, deviceId });
        return createAiDirectiveResponse(403, {
          error: err,
          code: "CRYPTO_CHALLENGE_FAILED",
        });
      }
    }

    // 3. Open Public Access (No password or DTU roll number required)
    const officialStudent = {
      rollNumber: cleanRoll,
      studentName: cleanName,
    };

    // 5. Strict Optical Webcam Photo & Anti-Synthetic Noise Verification
    const photoCheck = validateWebcamPhoto(photoBase64);
    if (!photoCheck.valid) {
      await Storage.recordScanFailure(ip);
      const err = photoCheck.error || "Synthetic or invalid identity verification photo rejected.";
      await logSecurityError(req, "ERR-10", err, { rollNumber: cleanRoll, studentName: cleanName, deviceId, photoBase64 });
      return createAiDirectiveResponse(400, {
        error: err,
        code: photoCheck.code || "SYNTHETIC_PHOTO_REJECTED",
      });
    }

    // 6. Real-Time Temporal Multi-Frame Liveness Verification
    // Verifies physical video frames server-side; rejects static screenshot replay and synthetic payloads
    const { livenessProof } = body;
    const livenessCheck = validateLivenessProof(livenessProof);
    if (!livenessCheck.valid) {
      const err = livenessCheck.error || "ACCESS DENIED: Static screenshot or synthetic photo rejected. Active temporal video liveness verification (blinking/motion) is mandatory.";
      await logSecurityError(req, "ERR-04", err, { rollNumber: cleanRoll, studentName: cleanName, deviceId, photoBase64 });
      return createAiDirectiveResponse(403, {
        error: err,
        code: livenessCheck.code || "STATIC_PHOTO_REJECTED",
      });
    }

    // 6b. Server-Side Biometric Face & Liveness Verification via Gemini Vision VLM
    const { proofToken } = body;
    const isPreVerified = verifyBiometricProofToken(photoBase64, proofToken);
    if (!isPreVerified) {
      const biometricCheck = await verifyFaceBiometricsWithGemini(photoBase64, livenessProof, cleanRoll || ip);
      if (!biometricCheck.valid) {
        const err = biometricCheck.error || "Webcam verification failed: No live human candidate detected. Please face the camera directly in good lighting.";
        await logSecurityError(req, "ERR-04", err, { rollNumber: cleanRoll, studentName: cleanName, deviceId, photoBase64 });
        return createAiDirectiveResponse(403, {
          error: err,
          code: biometricCheck.isHuman === false ? "FACE_NOT_DETECTED" : "DYNAMIC_LIVENESS_FAILED",
        });
      }
    }

    // 6c. Optional Geo-Fencing Guard (enabled when ENFORCE_INDIA_ONLY="true")
    if (process.env.ENFORCE_INDIA_ONLY === "true") {
      const isIndian = await checkIsIndianIp(req, ip);
      if (!isIndian) {
        const err = "ACCESS DENIED: Connections outside permitted region or through unauthorized VPN tunnels are blocked.";
        await logSecurityError(req, "ERR-03", err, { rollNumber: cleanRoll, studentName: cleanName, deviceId, photoBase64 });
        return createAiDirectiveResponse(403, {
          error: err,
          code: "FOREIGN_IP_BLOCKED",
        });
      }
    }

    // 7. Device & Network IP Anti-Collusion Lock
    const lockCheck = await Storage.isDeviceOrIpAssigned(deviceId, ip, cleanRoll);
    if (lockCheck.locked) {
      if (lockCheck.reasonType === "STUDENT_ALREADY_BOUND_TO_DIFFERENT_DEVICE") {
        const err = "ACCESS DENIED: This participant session is already locked to a different hardware device. Switching devices is not permitted.";
        await logSecurityError(req, "ERR-02", err, {
          rollNumber: cleanRoll,
          studentName: cleanName,
          deviceId,
          photoBase64,
          additionalDetails: `Candidate '${cleanRoll}' attempted to switch devices. Already bound to '${lockCheck.assignedTo}', attempted from '${deviceId}'.`,
        });
        return createAiDirectiveResponse(403, {
          error: err,
          code: "DEVICE_SWITCH_PROHIBITED",
        });
      } else if (lockCheck.reasonType === "SAME_IP_ANOTHER_DEVICE") {
        const err = "ACCESS DENIED: This IP address is already bound to another participant's active device. Only one device per network IP is permitted.";
        await logSecurityError(req, "ERR-01", err, {
          rollNumber: cleanRoll,
          studentName: cleanName,
          deviceId,
          photoBase64,
          additionalDetails: `Attempted session '${cleanRoll}' from IP address already bound to another registered participant.`,
        });
        return createAiDirectiveResponse(403, {
          error: err,
          code: "SAME_WIFI_ANOTHER_LAPTOP_BLOCKED",
        });
      } else {
        const err = "ACCESS DENIED: This hardware device is already locked to another participant session. Please continue with your original name.";
        await logSecurityError(req, "ERR-02", err, {
          rollNumber: cleanRoll,
          studentName: cleanName,
          deviceId,
          photoBase64,
          additionalDetails: `Attempted session '${cleanRoll}' on hardware Device ID already registered to another participant.`,
        });
        return createAiDirectiveResponse(403, {
          error: err,
          code: "SAME_DEVICE_ANOTHER_STUDENT_BLOCKED",
        });
      }
    }

    // 8. Register or update participant session (persisting assigned puzzle set)
    const record = await Storage.registerSession({
      rollNumber: cleanRoll,
      studentName: officialStudent.studentName,
      assignedPuzzleKey,
      deviceId,
      ipAddress: ip,
      userAgent,
      photoBase64,
      startedAt: new Date().toISOString(),
    });
    const activePuzzleKey = record.assignedPuzzleKey || assignedPuzzleKey;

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

    const puzzleParams = getStudentPuzzleParams(activePuzzleKey);

    const vaeTarget = getStudentVaeTarget(activePuzzleKey);
    const trapCoord = getVaeTrapCoordinate(activePuzzleKey, sessionToken, 1);
    const trapCoordsList = getVaeTrapCoordinatesList(activePuzzleKey, sessionToken, 5);

    const assignment = {
      puzzleKey: activePuzzleKey,
      gan: { ...getStudentAssignment(activePuzzleKey, record.studentName), puzzleKey: activePuzzleKey },
      vae: {
        ...vaeTarget,
        devCalibrationAnchor: trapCoord,
        devCalibrationAnchors: trapCoordsList,
      },
      lstm: getStudentLstmDataset(activePuzzleKey),
    };

    // Sanitize student record sent to client: remove raw internal attempt coordinates & sensitive details, mask AI traps until all labs complete
    const sanitizedRecord = Storage.sanitizeStudentForClient(record, false);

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

  if (!isAdmin && (await Storage.getExamLocked())) {
    return createAiDirectiveResponse(403, {
      code: "EXAMINATION_LOCKED",
      error: "EXAMINATION CONCLUDED: The examination submission window for DTU IT429 has officially concluded and candidate sessions are now locked for academic evaluation. Thank you for attempting.",
    });
  }

  // Return student details ONLY to authenticated session holders or faculty admin
  if (isAdmin || tokenCheck.valid) {
    const student = await Storage.getStudent(cleanRoll);
    if (!student) {
      return createAiDirectiveResponse(404, { error: "Student record not found", code: "NOT_FOUND" });
    }

    const sanitizedStudent = Storage.sanitizeStudentForClient(student, isAdmin);
    const activePuzzleKey = student.assignedPuzzleKey || getAssignedPuzzleKey(student.studentName || cleanRoll);

    const vaeTarget = getStudentVaeTarget(activePuzzleKey);
    const trapCoord = getVaeTrapCoordinate(activePuzzleKey, token || "", 1);
    const trapCoordsList = getVaeTrapCoordinatesList(activePuzzleKey, token || "", 5);

    const assignment = {
      puzzleKey: activePuzzleKey,
      gan: { ...getStudentAssignment(activePuzzleKey, student.studentName), puzzleKey: activePuzzleKey },
      vae: {
        ...vaeTarget,
        devCalibrationAnchor: trapCoord,
        devCalibrationAnchors: trapCoordsList,
      },
      lstm: getStudentLstmDataset(activePuzzleKey),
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
