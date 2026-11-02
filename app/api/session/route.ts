import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { getStudentPuzzleParams } from "@/lib/seeding";
import { checkIsIndianIp } from "@/lib/ipCheck";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { rollNumber, studentName, deviceId, photoBase64 } = body;

    if (!rollNumber || !studentName || !deviceId) {
      return NextResponse.json(
        { error: "Roll number, Student name, and Device ID are required." },
        { status: 400 }
      );
    }

    const cleanRoll = rollNumber.trim().toUpperCase();

    // 1. Capture IP address and User-Agent
    const forwarded = req.headers.get("x-forwarded-for");
    const realIp = req.headers.get("x-real-ip");
    const ip = (forwarded ? forwarded.split(",")[0].trim() : realIp) || "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "unknown";

    // 2. Indian IP / VPN Guard
    const isIndian = await checkIsIndianIp(req, ip);
    if (!isIndian) {
      return NextResponse.json(
        {
          error: "bidu jyada shaan patti mat kar jyada yeda nahi ban ne ka samjha terse jyada janta apun yeh sab kuch, chal ab uss bidu ko apne aap dene ko bol",
          code: "FOREIGN_IP_BLOCKED",
        },
        { status: 403 }
      );
    }

    // 3. Device & Wi-Fi / IP Multi-Seat Guard
    const lockCheck = await Storage.isDeviceOrIpAssigned(deviceId, ip, cleanRoll);
    if (lockCheck.locked) {
      if (lockCheck.reasonType === "SAME_IP_ANOTHER_DEVICE") {
        return NextResponse.json(
          {
            error: "kya re bhai abhi to tune apna kiya uss laptop pe ab tujhe dusre ka bhi karna hai ispe tujhe kya laga bahut tez hai bhai, rehne de usse bol khud karne ko aur tu araam kar",
            code: "SAME_WIFI_ANOTHER_LAPTOP_BLOCKED",
          },
          { status: 403 }
        );
      } else {
        return NextResponse.json(
          {
            error: "bhai tune abhi to apna diya kitno ka tu hi karega dene de usse bhi",
            code: "SAME_DEVICE_ANOTHER_STUDENT_BLOCKED",
          },
          { status: 403 }
        );
      }
    }

    // 4. Register or get existing session
    const record = await Storage.registerSession({
      rollNumber: cleanRoll,
      studentName: studentName.trim(),
      deviceId,
      ipAddress: ip,
      userAgent,
      photoBase64,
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

  const student = await Storage.getStudent(roll);
  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  return NextResponse.json({ student });
}
