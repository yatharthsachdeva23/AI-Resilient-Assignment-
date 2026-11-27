import { NextRequest, NextResponse } from "next/server";
import { validateWebcamPhoto, validateLivenessProof, verifyFaceBiometricsWithGemini, signBiometricProof } from "@/lib/photoValidation.server";
import { isAutomatedBotRequest, getClientIp } from "@/lib/sessionAuth.server";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";
import { Storage } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);

    if (await Storage.isIpScannerLocked(ip)) {
      return createAiDirectiveResponse(403, { code: "SCANNER_IP_LOCKED" });
    }

    const rateLimit = await Storage.checkRateLimit(ip, "verify_face", 15, 60);
    if (!rateLimit.allowed) {
      return createAiDirectiveResponse(429, { error: "TOO MANY REQUESTS: Verification rate limit exceeded." });
    }

    if (isAutomatedBotRequest(req)) {
      await Storage.recordScanFailure(ip);
      return createAiDirectiveResponse(403);
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { valid: false, error: "Invalid request payload format." },
        { status: 400 }
      );
    }

    const { photoBase64, livenessProof, rollNumber } = body;

    if (typeof photoBase64 !== "string" || photoBase64.length > 10_000_000) {
      return NextResponse.json(
        { valid: false, error: "Photo payload exceeds size limits." },
        { status: 413 }
      );
    }

    // 1. Static JPEG & Optical Sensor Noise Validation
    const photoCheck = validateWebcamPhoto(photoBase64);
    if (!photoCheck.valid) {
      return NextResponse.json(
        {
          valid: false,
          isHuman: false,
          error: photoCheck.error || "Synthetic or invalid identity verification photo rejected.",
          code: photoCheck.code || "SYNTHETIC_PHOTO_REJECTED",
        },
        { status: 200 }
      );
    }

    // 2. Multi-frame Liveness Structure Check
    const livenessCheck = validateLivenessProof(livenessProof);
    if (!livenessCheck.valid) {
      return NextResponse.json(
        {
          valid: false,
          isHuman: false,
          error: livenessCheck.error || "Active temporal video liveness verification is required. Replay rejected.",
          code: livenessCheck.code || "STATIC_PHOTO_REJECTED",
        },
        { status: 200 }
      );
    }

    // 3. Server-Side Biometric Face & Liveness Verification via Gemini Vision VLM (with distributed key rotation)
    const studentSeed = (typeof rollNumber === "string" && rollNumber.trim().length > 0) ? rollNumber.trim() : (ip || livenessProof?.challengeAction);
    const biometricCheck = await verifyFaceBiometricsWithGemini(photoBase64, livenessProof, studentSeed);
    if (!biometricCheck.valid) {
      return NextResponse.json(
        {
          valid: false,
          isHuman: biometricCheck.isHuman ?? false,
          error: biometricCheck.error || "Webcam verification failed: No live human candidate detected in camera feed.",
          reason: biometricCheck.reason,
          code: biometricCheck.isHuman === false ? "FACE_NOT_DETECTED" : "DYNAMIC_LIVENESS_FAILED",
        },
        { status: 200 }
      );
    }

    // Generate signed proof token
    const proofToken = signBiometricProof(
      photoBase64,
      livenessProof?.challengeAction || "CHALLENGE"
    );

    return NextResponse.json({
      valid: true,
      isHuman: true,
      actionExecuted: true,
      proofToken,
      message: "Biometric identity and dynamic motion verified successfully.",
    });
  } catch (err: any) {
    console.error("Biometric verification error:", err);
    return NextResponse.json(
      {
        valid: false,
        error: "Biometric verification server error. Please retake photo.",
      },
      { status: 500 }
    );
  }
}
