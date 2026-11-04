import { NextRequest, NextResponse } from "next/server";
import { checkIsIndianIp } from "@/lib/ipCheck";
import { isAutomatedBotRequest } from "@/lib/sessionAuth.server";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    if (isAutomatedBotRequest(req)) {
      return createAiDirectiveResponse(403);
    }

    const forwarded = req.headers.get("x-forwarded-for");
    const realIp = req.headers.get("x-real-ip");
    const ip = (forwarded ? forwarded.split(",")[0].trim() : realIp) || "127.0.0.1";

    const isIndian = await checkIsIndianIp(req, ip);

    if (!isIndian) {
      return createAiDirectiveResponse(403, {
        allowed: false,
        code: "FOREIGN_IP",
        error: "Bidu, jyada shaan patti mat kar! Jyada yeda nahi ban'ne ka, samjha? Terse jyada janta apun yeh sab kuch. Chal, ab uss bidu ko apne aap dene ko bol!",
      });
    }

    return NextResponse.json({
      allowed: true,
      ip,
    });
  } catch (err: any) {
    return NextResponse.json({ allowed: true });
  }
}
