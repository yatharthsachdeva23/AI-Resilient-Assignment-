import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { getStudentPuzzleParams } from "@/lib/seeding";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { rollNumber, studentName, deviceFingerprint } = body;

    if (!rollNumber || !studentName || !deviceFingerprint) {
      return NextResponse.json(
        { error: "Roll number, Student name, and Device Fingerprint are required." },
        { status: 400 }
      );
    }

    const cleanRoll = rollNumber.trim().toUpperCase();

    // Check device locking: Has this device already been used by someone else?
    const deviceCheck = Storage.isDeviceAssigned(deviceFingerprint, cleanRoll);
    if (deviceCheck.locked) {
      return NextResponse.json(
        {
          error: `DEVICE LOCKED: This machine is already permanently bound to student roll number ${deviceCheck.assignedTo}. Each student must take this exam on their own dedicated laptop.`,
        },
        { status: 403 }
      );
    }

    // Capture IP address and User-Agent
    const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "unknown";

    // Register or get existing session
    const record = Storage.registerSession({
      rollNumber: cleanRoll,
      studentName: studentName.trim(),
      deviceFingerprint,
      ipAddress: ip.split(",")[0].trim(),
      userAgent,
      startedAt: new Date().toISOString(),
    });

    const puzzleParams = getStudentPuzzleParams(cleanRoll);

    return NextResponse.json({
      success: true,
      student: record,
      puzzleParams,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const roll = searchParams.get("rollNumber");
  if (!roll) {
    return NextResponse.json({ error: "Roll number required" }, { status: 400 });
  }

  const student = Storage.getStudent(roll);
  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  return NextResponse.json({ student });
}
