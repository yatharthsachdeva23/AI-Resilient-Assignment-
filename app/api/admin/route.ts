import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";
import { getClientIp, verifyAdminPasskey } from "@/lib/sessionAuth.server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);

  // 1. IP Scanner Lockout Check
  if (await Storage.isIpScannerLocked(ip)) {
    return createAiDirectiveResponse(403, { error: "ACCESS DENIED: IP address locked due to repeated unauthorized attempts." });
  }

  // 2. Sliding window rate limit on admin queries (max 20 per minute)
  const rateLimit = await Storage.checkRateLimit(ip, "admin_access", 20, 60);
  if (!rateLimit.allowed) {
    return createAiDirectiveResponse(429, { error: "TOO MANY REQUESTS: Admin query rate limit exceeded." });
  }

  // 3. Timing-Safe Passkey Verification
  const { searchParams } = new URL(req.url);
  const rawKey = req.headers.get("x-admin-key") || searchParams.get("key") || "";

  if (!verifyAdminPasskey(rawKey)) {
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

  let students = await Storage.getAllStudents();
  if (students.length === 0) {
    students = await Storage.seedRosterStudents();
  }
  const accessLogs = await Storage.getAccessLogs();
  const aiDetections = await Storage.getAiDetections();
  const errorLogs = await Storage.getErrorLogs();
  const redisInfo = Storage.getRedisInfo();

  // Bandwidth optimization: Default background queries are lightweight (stripping heavy base64 historical arrays)
  const isLightweight = searchParams.get("full") !== "true";
  const processedStudents = isLightweight
    ? students.map((s) => ({
        ...s,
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

  // Keep logs bounded to latest 50 to avoid runaway transfer sizes
  const trimmedAccessLogs = isLightweight ? accessLogs.slice(0, 50) : accessLogs;
  const trimmedAiDetections = isLightweight ? aiDetections.slice(0, 50) : aiDetections;
  const trimmedErrorLogs = isLightweight ? errorLogs.slice(0, 50) : errorLogs;

  return NextResponse.json(
    {
      timestamp: new Date().toISOString(),
      totalActive: students.length,
      redisInfo,
      students: processedStudents,
      accessLogs: trimmedAccessLogs,
      aiDetections: trimmedAiDetections,
      errorLogs: trimmedErrorLogs,
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        "Pragma": "no-cache",
        "Expires": "0",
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
    const resetStudent = await Storage.resetStudentAttempts(rollNumber);
    return NextResponse.json({
      success: true,
      message: `All audit history, artworks, verification photos, AI detection records, and logs for candidate '${resetStudent.studentName}' (${resetStudent.rollNumber}) have been purged. The candidate remains registered in the roster as an unattempted student.`,
      student: resetStudent,
    });
  }

  if (action === "clear_locks") {
    await Storage.clearLocksOnly();
    return NextResponse.json({
      success: true,
      message: "All device and IP locks have been cleared.",
    });
  }

  if (action === "clear_logs") {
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
    await Storage.resetAllAttempts();
    return NextResponse.json({
      success: true,
      message: "All student attempt histories, locks, and logs have been reset to 0 while keeping student accounts.",
    });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
