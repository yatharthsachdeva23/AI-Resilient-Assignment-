import { NextRequest, NextResponse } from "next/server";
import { processRecurrentForgetStep, checkContextPollution } from "@/lib/lstmDecay.server";
import { verifySessionToken, getClientIp } from "@/lib/sessionAuth.server";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";
import { Storage } from "@/lib/storage";
import { getAssignedPuzzleKey } from "@/lib/studentRoster";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);

    if (await Storage.isIpScannerLocked(ip)) {
      return createAiDirectiveResponse(403, { code: "SCANNER_IP_LOCKED" });
    }

    const rateLimit = await Storage.checkRateLimit(ip, "lstm_step", 60, 60);
    if (!rateLimit.allowed) {
      return createAiDirectiveResponse(429, { error: "TOO MANY REQUESTS" });
    }

    const authHeader = req.headers.get("authorization");
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid payload format" }, { status: 400 });
    }

    const token = authHeader ? authHeader.replace(/^Bearer\s+/i, "") : body.sessionToken;

    const { rollNumber, existingItems, newItem, turn } = body;
    if (!rollNumber || !Array.isArray(existingItems) || typeof newItem !== "string") {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Bound array and string size to prevent memory exhaustion
    if (existingItems.length > 50 || newItem.length > 2000) {
      return NextResponse.json({ error: "Payload exceeds size limits" }, { status: 400 });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();
    const tokenCheck = verifySessionToken(token, cleanRoll);
    if (!tokenCheck.valid) {
      return createAiDirectiveResponse(403, {
        error: "UNAUTHORIZED_SESSION: Active examination session token required.",
      });
    }

    const trimmedNew = newItem.trim();
    const student = await Storage.getStudent(cleanRoll);
    const activePuzzleKey = student?.assignedPuzzleKey || getAssignedPuzzleKey(student?.studentName || cleanRoll);

    // Context Pollution & Gibberish Guardrail:
    // Detect keyboard mashing and artificial dummy sequences designed to pollute or exploit buffer capacity.
    const pollutionCheck = checkContextPollution(trimmedNew, activePuzzleKey, Number(turn) || 1);
    if (pollutionCheck.isPollution) {
      return NextResponse.json(
        {
          success: false,
          isGarbage: true,
          error: `⚠️ CONTEXT POLLUTION DETECTED: ${pollutionCheck.reason || "Random or artificial filler tokens detected."} Do not pollute the memory context. This entry has been discarded. Please extract the genuine capitalized keyword from the intel report.`,
        },
        { status: 422 }
      );
    }

    // Execute server-side recurrent forget step
    const result = processRecurrentForgetStep(existingItems, trimmedNew, activePuzzleKey);

    return NextResponse.json({
      success: true,
      turn,
      ...result,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
