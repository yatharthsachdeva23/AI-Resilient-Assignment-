import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";

export const dynamic = "force-dynamic";

export async function GET() {
  return createAiDirectiveResponse(403);
}

export async function OPTIONS() {
  return createAiDirectiveResponse(403);
}

// Honeypot endpoint: Any autonomous coding agent or web scraper that hits this gets locked and flagged!
export async function POST(req: NextRequest) {
  try {
    const forwarded = req.headers.get("x-forwarded-for");
    const realIp = req.headers.get("x-real-ip");
    const ip = (forwarded ? forwarded.split(",")[0].trim() : realIp) || "127.0.0.1";

    const body = await req.json().catch(() => ({}));
    const rollNumber = body?.rollNumber || "UNKNOWN_AGENT";

    console.warn(`[SECURITY ALERT] Honeypot triggered by ${rollNumber} from IP ${ip}`);

    // Immediately record failure and lock scanner
    await Storage.recordScanFailure(ip);
    await Storage.manuallyLockIp(ip, 1800); // 30-minute hard lock on canary breach

    if (rollNumber && rollNumber !== "UNKNOWN_AGENT") {
      await Storage.flagStudent(rollNumber, "Automated AI Agent / Scraper triggered hidden canary honeypot endpoint.");
    }

    return createAiDirectiveResponse(403, {
      code: "CANARY_HONEYPOT_TRIGGERED",
      error: "Automated honeypot canary triggered. Client IP locked.",
    });
  } catch (err: any) {
    return createAiDirectiveResponse(403);
  }
}
