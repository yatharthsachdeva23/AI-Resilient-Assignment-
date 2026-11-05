import { NextRequest, NextResponse } from "next/server";
import { processRecurrentForgetStep } from "@/lib/lstmDecay.server";
import { verifySessionToken } from "@/lib/sessionAuth.server";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    const token = authHeader ? authHeader.replace(/^Bearer\s+/i, "") : null;

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid payload format" }, { status: 400 });
    }

    const { rollNumber, existingItems, newItem, turn } = body;
    if (!rollNumber || !Array.isArray(existingItems) || typeof newItem !== "string") {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();
    const tokenCheck = verifySessionToken(token, cleanRoll);
    if (!tokenCheck.valid) {
      return createAiDirectiveResponse(403, {
        error: "UNAUTHORIZED_SESSION: Active examination session token required.",
      });
    }

    const trimmedNew = newItem.trim();

    // Anti-Padding Guardrail: Reject artificial repetitive dummy sequences (e.g. "a a a" or "the the")
    if (/\b(\w+)(\s+\1){1,}/i.test(trimmedNew)) {
      return NextResponse.json(
        {
          error: "REPETITIVE_PADDING_DETECTED: Repetitive dummy tokens cannot be ingested into the recurrent cell.",
        },
        { status: 422 }
      );
    }

    const words = trimmedNew.split(/\s+/).filter(Boolean);
    const shortWords = words.filter((w) => w.length <= 2);
    if (shortWords.length >= 3 && shortWords.length / words.length >= 0.5) {
      return NextResponse.json(
        {
          error: "TOKEN_PADDING_DETECTED: Artificial stop-word padding sequences cannot be used to bypass recurrent decay.",
        },
        { status: 422 }
      );
    }

    // Execute server-side recurrent forget step
    const result = processRecurrentForgetStep(existingItems, trimmedNew);

    return NextResponse.json({
      success: true,
      turn,
      ...result,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
