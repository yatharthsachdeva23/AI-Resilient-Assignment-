import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";
import { getClientIp, verifyAdminPasskey, verifyActionPasscode } from "@/lib/sessionAuth.server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// High-performance server-side cache for lightweight admin polling (10s TTL)
// Slashes Upstash Redis commands by >95% across rapid admin polls and multiple open tabs
let adminCache: { timestamp: number; payload: any } | null = null;

function invalidateAdminCache() {
  adminCache = null;
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const { searchParams } = new URL(req.url);
  const rawKey = req.headers.get("x-admin-key") || searchParams.get("key") || "";

  // 1. Timing-Safe Passkey Verification FIRST
  // Verified faculty polling completely bypasses Redis rate-limiting and scanner checks, saving 2-3 Redis commands per poll
  const isAuthorized = verifyAdminPasskey(rawKey);
  if (!isAuthorized) {
    if (await Storage.isIpScannerLocked(ip)) {
      return createAiDirectiveResponse(403, { error: "ACCESS DENIED: IP address locked due to repeated unauthorized attempts." });
    }
    const rateLimit = await Storage.checkRateLimit(ip, "admin_access", 20, 60);
    if (!rateLimit.allowed) {
      return createAiDirectiveResponse(429, { error: "TOO MANY REQUESTS: Admin query rate limit exceeded." });
    }
    await Storage.recordScanFailure(ip);
    return createAiDirectiveResponse(403, { error: "Unauthorized access to Faculty Admin Dashboard" });
  }

  // Support single-candidate full payload fetch on-demand (Audit Modal / Gallery)
  const requestedRoll = searchParams.get("studentRoll");
  if (requestedRoll) {
    const clean = requestedRoll.trim().toUpperCase();
    const st = await Storage.getStudent(clean);
    return NextResponse.json({ success: true, student: st });
  }

  const isLightweight = searchParams.get("full") !== "true";
  const cacheBust = searchParams.get("_t");

  // Check 10-second in-memory server cache for lightweight admin polls (0 Redis commands)
  const now = Date.now();
  if (isLightweight && !cacheBust && adminCache && now - adminCache.timestamp < 10000) {
    return NextResponse.json(adminCache.payload, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        "Pragma": "no-cache",
        "Expires": "0",
        "X-Admin-Cache": "HIT",
      },
    });
  }

  let students = await Storage.getAllStudents();
  if (students.length === 0) {
    students = await Storage.seedRosterStudents();
  }
  const accessLogs = await Storage.getAccessLogs(50);
  const aiDetections = await Storage.getAiDetections(50);
  const errorLogs = await Storage.getErrorLogs(50);
  const isExamLocked = await Storage.getExamLocked(Boolean(cacheBust));
  const redisInfo = Storage.getRedisInfo();

  // Bandwidth optimization: Default background queries are lightweight (stripping heavy base64 photos & historical image arrays)
  const processedStudents = isLightweight
    ? students.map((s) => ({
        ...s,
        photoBase64: undefined,
        lab1ImageBase64: undefined,
        generatedArtworkBase64: undefined,
        hasPhoto: Boolean(s.photoBase64),
        hasLab1Image: Boolean(s.lab1ImageBase64),
        allFacePhotos: (s.allFacePhotos || []).map((p) => ({
          id: p.id,
          timestamp: p.timestamp,
          systemAttemptNumber: p.systemAttemptNumber,
        })),
        allLab1Images: (s.allLab1Images || []).map((img) => ({
          id: img.id,
          timestamp: img.timestamp,
          attemptNumber: img.attemptNumber,
          systemAttemptNumber: img.systemAttemptNumber,
          score: img.score,
        })),
        history: (s.history || []).map((h) => ({
          ...h,
          details: h.details ? { ...h.details, submittedImageBase64: undefined } : undefined,
        })),
      }))
    : students;

  const processedAiDetections = isLightweight
    ? aiDetections.map((d) => {
        if (!d.auditDetails || typeof d.auditDetails !== "object") return d;
        const {
          submittedImageBase64,
          photoBase64,
          candidateImageBase64,
          generatedImageBase64,
          ...cleanDetails
        } = d.auditDetails as any;
        return {
          ...d,
          hasSubmittedImage: Boolean(submittedImageBase64 || photoBase64 || candidateImageBase64),
          auditDetails: cleanDetails,
        };
      })
    : aiDetections;

  const processedErrorLogs = isLightweight
    ? errorLogs.map((e) => ({
        ...e,
        photoBase64: undefined,
        hasPhoto: Boolean(e.photoBase64),
      }))
    : errorLogs;

  const payload = {
    timestamp: new Date().toISOString(),
    totalActive: students.length,
    isExamLocked,
    redisInfo,
    students: processedStudents,
    accessLogs,
    aiDetections: processedAiDetections,
    errorLogs: processedErrorLogs,
  };

  if (isLightweight) {
    adminCache = { timestamp: now, payload };
  }

  return NextResponse.json(
    payload,
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        "Pragma": "no-cache",
        "Expires": "0",
        "X-Admin-Cache": "MISS",
      },
    }
  );
}

// Reset / Purge attempt history and student records
export async function DELETE(req: NextRequest) {
  const ip = getClientIp(req);

  if (await Storage.isIpScannerLocked(ip)) {
    return createAiDirectiveResponse(403, { error: "ACCESS DENIED: IP locked." });
  }

  const { searchParams } = new URL(req.url);
  const rawKey = req.headers.get("x-admin-key") || searchParams.get("key") || "";
  const rollNumber = searchParams.get("rollNumber");

  if (!verifyAdminPasskey(rawKey)) {
    await Storage.recordScanFailure(ip);
    return createAiDirectiveResponse(403, { error: "Unauthorized access to Admin Dashboard" });
  }

  // Security Check: Secondary passcode ("123456") required for destructive purge
  const actionPasscode = req.headers.get("x-action-passcode") || searchParams.get("passcode") || "";
  if (!verifyActionPasscode(actionPasscode)) {
    return NextResponse.json(
      { error: "ACCESS DENIED: Security passcode (123456) is required for purging records." },
      { status: 403 }
    );
  }

  invalidateAdminCache();
  if (rollNumber) {
    const resetStudent = await Storage.resetStudentAttempts(rollNumber);
    return NextResponse.json({
      success: true,
      message: `All audit history, artworks, verification photos, AI detection records, and logs for candidate '${resetStudent.studentName}' (${resetStudent.rollNumber}) have been purged. The candidate remains registered in the roster as an unattempted student.`,
      student: resetStudent,
    });
  }

  await Storage.resetAllAttempts();
  return NextResponse.json({
    success: true,
    message: "All attempt histories, artworks, photos, locks, and logs have been reset while preserving all registered student accounts in the roster.",
  });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);

  if (await Storage.isIpScannerLocked(ip)) {
    return createAiDirectiveResponse(403, { error: "ACCESS DENIED: IP locked." });
  }

  const body = await req.json().catch(() => ({}));
  const rawKey = req.headers.get("x-admin-key") || body.key || "";
  const { action, rollNumber } = body;

  if (!verifyAdminPasskey(rawKey)) {
    await Storage.recordScanFailure(ip);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if ((action === "reset_student" || action === "delete_student") && rollNumber) {
    const actionPasscode = req.headers.get("x-action-passcode") || body.passcode || "";
    if (!verifyActionPasscode(actionPasscode)) {
      return NextResponse.json(
        { error: "ACCESS DENIED: Security passcode (123456) is required for purging candidate history." },
        { status: 403 }
      );
    }
    const resetStudent = await Storage.resetStudentAttempts(rollNumber);
    return NextResponse.json({
      success: true,
      message: `All audit history, artworks, verification photos, AI detection records, and logs for candidate '${resetStudent.studentName}' (${resetStudent.rollNumber}) have been purged. The candidate remains registered in the roster as an unattempted student.`,
      student: resetStudent,
    });
  }

  if (action === "set_exam_lock") {
    const locked = Boolean(body.locked);
    await Storage.setExamLocked(locked);
    invalidateAdminCache();
    return NextResponse.json({
      success: true,
      isExamLocked: locked,
      message: locked
        ? "Examination portal is now LOCKED. Student logins and submissions are blocked."
        : "Examination portal is now UNLOCKED. Students can log in and submit their work.",
    });
  }

  if (action === "clear_locks") {
    const actionPasscode = req.headers.get("x-action-passcode") || body.passcode || "";
    if (!verifyActionPasscode(actionPasscode)) {
      return NextResponse.json(
        { error: "ACCESS DENIED: Security passcode (123456) is required for clearing locks." },
        { status: 403 }
      );
    }
    await Storage.clearLocksOnly();
    invalidateAdminCache();
    return NextResponse.json({
      success: true,
      message: "All device and IP locks have been cleared.",
    });
  }

  if (action === "clear_logs") {
    const actionPasscode = req.headers.get("x-action-passcode") || body.passcode || "";
    if (!verifyActionPasscode(actionPasscode)) {
      return NextResponse.json(
        { error: "ACCESS DENIED: Security passcode (123456) is required for clearing logs." },
        { status: 403 }
      );
    }
    await Storage.clearLogsOnly();
    return NextResponse.json({
      success: true,
      message: "All access logs have been cleared.",
    });
  }

  if (action === "seed_students") {
    const list = await Storage.seedRosterStudents();
    return NextResponse.json({
      success: true,
      message: `Seeded ${list.length} student records and test accounts.`,
    });
  }

  if (action === "reset_all") {
    const actionPasscode = req.headers.get("x-action-passcode") || body.passcode || "";
    if (!verifyActionPasscode(actionPasscode)) {
      return NextResponse.json(
        { error: "ACCESS DENIED: Security passcode (123456) is required for purging records." },
        { status: 403 }
      );
    }
    await Storage.resetAllAttempts();
    return NextResponse.json({
      success: true,
      message: "All student attempt histories, locks, and logs have been reset to 0 while keeping student accounts.",
    });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
