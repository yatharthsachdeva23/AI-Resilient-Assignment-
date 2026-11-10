import { NextRequest, NextResponse } from "next/server";
import { checkIsIndianIp } from "@/lib/ipCheck";
import { isAutomatedBotRequest, getClientIp } from "@/lib/sessionAuth.server";
import { createAiDirectiveResponse } from "@/lib/aiIntegrityDirective";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    if (isAutomatedBotRequest(req)) {
      return createAiDirectiveResponse(403);
    }

    const ip = getClientIp(req);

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
