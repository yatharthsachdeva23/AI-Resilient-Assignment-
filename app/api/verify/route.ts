import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { isAutomatedBotRequest } from "@/lib/sessionAuth.server";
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
    if (isAutomatedBotRequest(req)) {
      return createAiDirectiveResponse(403);
    }

    const body = await req.json().catch(() => ({}));
    const { rollNumber, action } = body;

    if (!rollNumber) {
      return createAiDirectiveResponse(400, { error: "Roll number is required" });
    }

    // Focus strikes have been removed - free window switching allowed
    if (action === "log_strike") {
      return NextResponse.json({
        success: true,
        message: "Focus restrictions disabled",
      });
    }

    return NextResponse.json({ success: true, message: "Action recorded" });
  } catch (err: any) {
    return createAiDirectiveResponse(403);
  }
}
