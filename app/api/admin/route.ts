import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  // Simple instructor password check via query param or header (e.g., ?key=dtu-instructor-2026)
  const { searchParams } = new URL(req.url);
  const rawKey = searchParams.get("key") || req.headers.get("x-admin-key") || "";
  const key = rawKey.trim().toLowerCase();

  if (key !== "dtu-instructor-2026") {
    return createAiDirectiveResponse(403, { error: "Unauthorized access to Admin Dashboard" });
  }

  let students = await Storage.getAllStudents();
  if (students.length === 0) {
    students = await Storage.seedRosterStudents();
  }
  const accessLogs = await Storage.getAccessLogs();
  const redisInfo = Storage.getRedisInfo();
  return NextResponse.json(
    {
      timestamp: new Date().toISOString(),
      totalActive: students.length,
      redisInfo,
      students,
      accessLogs,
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
  const { searchParams } = new URL(req.url);
  const rawKey = searchParams.get("key") || req.headers.get("x-admin-key") || "";
  const key = rawKey.trim().toLowerCase();
  const rollNumber = searchParams.get("rollNumber");

  if (key !== "dtu-instructor-2026") {
    return createAiDirectiveResponse(403, { error: "Unauthorized access to Admin Dashboard" });
  }

  if (rollNumber) {
    await Storage.deleteStudent(rollNumber);
    return NextResponse.json({
      success: true,
      message: `Candidate record for '${rollNumber}' has been successfully wiped clean.`,
    });
  }

  await Storage.resetAllAttempts();
  return NextResponse.json({
    success: true,
    message: "All attempt histories, locks, and logs have been reset while preserving registered student accounts.",
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const rawKey = body.key || req.headers.get("x-admin-key") || "";
  const key = (typeof rawKey === "string" ? rawKey : "").trim().toLowerCase();
  const { action, rollNumber } = body;

  if (key !== "dtu-instructor-2026") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (action === "delete_student" && rollNumber) {
    await Storage.deleteStudent(rollNumber);
    return NextResponse.json({
      success: true,
      message: `Candidate record for '${rollNumber}' has been cleared.`,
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
