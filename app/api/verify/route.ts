import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { rollNumber, action, payload } = body;

    if (!rollNumber) {
      return NextResponse.json({ success: false, error: "Roll number is required" }, { status: 400 });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();

    // Focus strikes have been removed - free window switching allowed
    if (action === "log_strike") {
      return NextResponse.json({
        success: true,
        message: "Focus restrictions disabled",
      });
    }

    return NextResponse.json({ success: true, message: "Action recorded" });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "Verification request failed" }, { status: 500 });
  }
}
