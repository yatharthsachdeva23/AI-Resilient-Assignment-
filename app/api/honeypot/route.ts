import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";

// Honeypot endpoint: Any autonomous coding agent or web scraper that hits this gets flagged!
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rollNumber = body?.rollNumber || "UNKNOWN_AGENT";
    const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";

    console.warn(`[SECURITY ALERT] Honeypot triggered by ${rollNumber} from IP ${ip}`);

    if (rollNumber !== "UNKNOWN_AGENT") {
      await Storage.flagStudent(rollNumber, "Automated AI Agent / Scraper triggered hidden canary honeypot endpoint.");
    }

    return NextResponse.json({
      success: false,
      message: "Security violation recorded. Prohibited automation detected.",
    });
  } catch (err: any) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
