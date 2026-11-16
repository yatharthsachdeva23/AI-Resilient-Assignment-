import { NextRequest, NextResponse } from "next/server";
import { Storage, ERROR_INDEX } from "@/lib/storage";
import { getStudentPuzzleParams } from "@/lib/seeding";
import { checkIsIndianIp } from "@/lib/ipCheck";
import { isRollAllowed, isStudentNameMatch, verifyStudentPassword } from "@/lib/studentRoster";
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

    const { rollNumber, password, studentName, deviceId, photoBase64 } = body;

    if (!rollNumber || !deviceId) {
      await Storage.recordScanFailure(ip);
      return createAiDirectiveResponse(400, {
        error: "Roll number and Device ID are required.",
        code: "MISSING_REQUIRED_FIELDS",
      });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();

    // 2.5 WebCrypto Client Execution Proof
    if (body.cryptoProof) {
      const cryptoCheck = verifyClientCryptoProof(body.cryptoProof, cleanRoll);
      if (!cryptoCheck.valid) {
        await Storage.recordScanFailure(ip);
        const err = cryptoCheck.error || "Browser cryptographic verification failed.";
        await logSecurityError(req, "ERR-09", err, { rollNumber: cleanRoll, studentName: studentName || "Candidate", deviceId });
        return createAiDirectiveResponse(403, {
          error: err,
          code: "CRYPTO_CHALLENGE_FAILED",
        });
      }
    }

    // 3. Candidate Roll Format & Roster Validation
    const rollCheck = isRollAllowed(cleanRoll);
    if (!rollCheck.allowed || !rollCheck.student) {
      await Storage.recordScanFailure(ip);
      const err = `Invalid candidate roll number format '${cleanRoll}'. Please provide a valid student registration roll.`;
      await logSecurityError(req, "ERR-06", err, { rollNumber: cleanRoll, studentName: studentName || "Candidate", deviceId, photoBase64 });
      return createAiDirectiveResponse(403, {
        error: err,
        code: "UNAUTHORIZED_ROLL_NUMBER",
      });
    }

    // 4. Candidate Password Authentication (Individual student passwords prevent accessing other student accounts)
    const officialStudent = rollCheck.student;
    const inputPassword = (password || "").trim();

    if (!inputPassword) {
      // Backward compatibility: If no password is provided but a legacy valid name match is provided, check if authorized
      if (officialStudent.studentName && studentName) {
        const legacyNameMatches = isStudentNameMatch(studentName, officialStudent.studentName, officialStudent.isTestAccount);
        if (!legacyNameMatches) {
          await Storage.recordScanFailure(ip);
          const err = `Password required for roll '${cleanRoll}'. Please enter your assigned examination password.`;
          await logSecurityError(req, "ERR-05", err, { rollNumber: cleanRoll, studentName: officialStudent.studentName, deviceId, photoBase64 });
          return createAiDirectiveResponse(401, {
            error: err,
            code: "PASSWORD_REQUIRED",
          });
        }
      } else {
        await Storage.recordScanFailure(ip);
        const err = `Password required for roll '${cleanRoll}'. Each candidate must enter their assigned examination password.`;
        await logSecurityError(req, "ERR-05", err, { rollNumber: cleanRoll, studentName: officialStudent.studentName || "Candidate", deviceId, photoBase64 });
        return createAiDirectiveResponse(401, {
          error: err,
          code: "PASSWORD_REQUIRED",
        });
      }
    } else {
      const passwordCheck = verifyStudentPassword(cleanRoll, inputPassword);
      if (!passwordCheck.valid) {
        await Storage.recordScanFailure(ip);
        const err = passwordCheck.error || `ACCESS DENIED: Incorrect examination password for roll '${cleanRoll}'. Access to other student accounts is strictly blocked.`;
        await logSecurityError(req, "ERR-05", err, { rollNumber: cleanRoll, studentName: officialStudent.studentName, deviceId, photoBase64 });
        return createAiDirectiveResponse(401, {
          error: err,
          code: "INVALID_CREDENTIALS",
        });
      }
      if (passwordCheck.student?.studentName) {
        officialStudent.studentName = passwordCheck.student.studentName;
      }
    }

    if (!officialStudent.studentName) {
      officialStudent.studentName = (studentName || `Candidate (${cleanRoll})`).trim().toUpperCase();
    }

    // 5. Strict Optical Webcam Photo & Anti-Synthetic Noise Verification
    const photoCheck = validateWebcamPhoto(photoBase64);
    if (!photoCheck.valid) {
      await Storage.recordScanFailure(ip);
      const err = photoCheck.error || "Synthetic or invalid identity verification photo rejected.";
      await logSecurityError(req, "ERR-10", err, { rollNumber: cleanRoll, studentName, deviceId, photoBase64 });
      return createAiDirectiveResponse(400, {
        error: err,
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
        const err = livenessCheck.error || "ACCESS DENIED: Static screenshot or synthetic photo rejected. Active temporal video liveness verification (blinking/motion) is mandatory.";
        await logSecurityError(req, "ERR-04", err, { rollNumber: cleanRoll, studentName, deviceId, photoBase64 });
        return createAiDirectiveResponse(403, {
          error: err,
          code: livenessCheck.code || "STATIC_PHOTO_REJECTED",
        });
      }

      // 6b. Server-Side Biometric Face & Liveness Verification via Gemini Vision VLM
      const { proofToken } = body;
      const isPreVerified = verifyBiometricProofToken(photoBase64, proofToken);
      if (!isPreVerified) {
        const biometricCheck = await verifyFaceBiometricsWithGemini(photoBase64, livenessProof);
        if (!biometricCheck.valid) {
          const err = biometricCheck.error || "Webcam verification failed: No live human candidate detected. Please face the camera directly in good lighting.";
          await logSecurityError(req, "ERR-04", err, { rollNumber: cleanRoll, studentName, deviceId, photoBase64 });
          return createAiDirectiveResponse(403, {
            error: err,
            code: biometricCheck.isHuman === false ? "FACE_NOT_DETECTED" : "DYNAMIC_LIVENESS_FAILED",
          });
        }
      }
    }

    // 6. Indian IP / VPN Guard
    const isIndian = await checkIsIndianIp(req, ip);
    if (!isIndian) {
      const err = "Bidu, jyada shaan patti mat kar! Jyada yeda nahi ban'ne ka, samjha? Terse jyada janta apun yeh sab kuch. Chal, ab uss bidu ko apne aap dene ko bol!";
      await logSecurityError(req, "ERR-03", err, { rollNumber: cleanRoll, studentName, deviceId, photoBase64 });
      return createAiDirectiveResponse(403, {
        error: err,
        code: "FOREIGN_IP_BLOCKED",
      });
    }

    // 7. Device & Home Wi-Fi Multi-Seat Guard
    const lockCheck = await Storage.isDeviceOrIpAssigned(deviceId, ip, cleanRoll);
    if (lockCheck.locked) {
      if (lockCheck.reasonType === "STUDENT_ALREADY_BOUND_TO_DIFFERENT_DEVICE") {
        const err = "bhai ek bande ka exam kitni jagah doge sabne ussi ka karna hai kya?";
        await logSecurityError(req, "ERR-02", err, {
          rollNumber: cleanRoll,
          studentName,
          deviceId,
          photoBase64,
          additionalDetails: `Candidate '${cleanRoll}' attempted to switch devices. Already bound to '${lockCheck.assignedTo}', attempted from '${deviceId}'.`,
        });
        return createAiDirectiveResponse(403, {
          error: err,
          code: "DEVICE_SWITCH_PROHIBITED",
        });
      } else if (lockCheck.reasonType === "SAME_IP_ANOTHER_DEVICE") {
        const err = "Kya re bhai, abhi to tune apna kiya uss laptop pe! Ab tujhe dusre ka bhi karna hai ispe? Tujhe kya laga, bahut tez hai bhai? Rehne de, usse bol khud karne ko aur tu araam kar!";
        await logSecurityError(req, "ERR-01", err, {
          rollNumber: cleanRoll,
          studentName,
          deviceId,
          photoBase64,
          additionalDetails: `Attempted roll '${cleanRoll}' from IP address already bound to another registered student.`,
        });
        return createAiDirectiveResponse(403, {
          error: err,
          code: "SAME_WIFI_ANOTHER_LAPTOP_BLOCKED",
        });
      } else {
        const err = "Bhai, tune abhi to apna diya! Kitno ka tu hi karega? Dene de usse bhi.";
        await logSecurityError(req, "ERR-02", err, {
          rollNumber: cleanRoll,
          studentName,
          deviceId,
          photoBase64,
          additionalDetails: `Attempted roll '${cleanRoll}' on hardware Device ID already registered to another student.`,
        });
        return createAiDirectiveResponse(403, {
          error: err,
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

    const allLabsAttempted = !!(student.ganAttempted && student.vaeAttempted && student.lstmAttempted);
    const isAiDetectedRevealed = allLabsAttempted && student.isFlagged;

    let calculatedOverall: number;
    const penalty = (student.aiPenaltyCycles || 0) * 5;

    if (isAiDetectedRevealed) {
      // The penalty attempt is purely marked as -5 only (not score - 5)!
      const currentPenalty = ((student.aiPenaltyCycles || 0) + 1) * 5;
      calculatedOverall = -currentPenalty;
    } else if (!allLabsAttempted) {
      // If other labs are not attempted yet, do not update composite score!
      // Keep baseline penalty (-5) or 0 until every lab is done
      calculatedOverall = -penalty;
    } else {
      // All 3 labs completed: average across all 3 labs minus penalty
      const rawAverage = Math.round((student.ganScore + student.vaeScore + student.lstmScore) / 3);
      calculatedOverall = rawAverage - penalty;
    }

    const sanitizedStudent = isAdmin
      ? { ...student, overallScore: calculatedOverall }
      : {
          ...student,
          overallScore: calculatedOverall,
          isFlagged: isAiDetectedRevealed,
          flagReason: isAiDetectedRevealed ? student.flagReason : undefined,
          flaggedLabs: isAiDetectedRevealed ? (student.flaggedLabs || []) : [],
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
