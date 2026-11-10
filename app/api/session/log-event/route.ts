import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { isAutomatedBotRequest, getClientIp } from "@/lib/sessionAuth.server";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";

export const dynamic = "force-dynamic";

export async function GET() {
  return createAiDirectiveResponse(403);
}

export async function OPTIONS() {
  return createAiDirectiveResponse(403);
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);

    if (await Storage.isIpScannerLocked(ip)) {
      return createAiDirectiveResponse(403);
    }

    const rateLimit = await Storage.checkRateLimit(ip, "log_event", 30, 60);
    if (!rateLimit.allowed) {
      return createAiDirectiveResponse(429);
    }

    if (isAutomatedBotRequest(req)) {
      return createAiDirectiveResponse(403);
    }

    let body: any = {};
    const text = await req.text();
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        body = {};
      }
    }

    const { eventType, rollNumber, studentName, deviceId, details } = body;
    const userAgent = req.headers.get("user-agent") || "unknown";

    if (rollNumber) {
      const cleanRoll = rollNumber.trim().toUpperCase();
      let resolvedName = studentName;
      if (!resolvedName) {
        const student = await Storage.getStudent(cleanRoll);
        resolvedName = student?.studentName || cleanRoll;
      }

      await Storage.recordAccessLog({
        eventType: eventType === "EXIT" ? "EXIT" : "ENTRY",
        rollNumber: cleanRoll,
        studentName: resolvedName || "Candidate",
        deviceId: deviceId || "unknown_device",
        ipAddress: ip,
        userAgent,
        details: details || (eventType === "EXIT" ? "Browser window closed or tab exited" : "Portal session opened"),
      });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
