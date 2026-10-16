import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";

export async function GET(req: NextRequest) {
  // Simple instructor password check via query param or header (e.g., ?key=dtu-instructor-2026)
  const { searchParams } = new URL(req.url);
  const key = searchParams.get("key");

  if (key !== "dtu-instructor-2026") {
    return NextResponse.json({ error: "Unauthorized access to Admin Dashboard" }, { status: 401 });
  }

  const students = Storage.getAllStudents();
  return NextResponse.json({
    timestamp: new Date().toISOString(),
    totalActive: students.length,
    students,
  });
}
