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

    if (process.env.ENFORCE_INDIA_ONLY === "true") {
      const isIndian = await checkIsIndianIp(req, ip);

      if (!isIndian) {
        return createAiDirectiveResponse(403, {
          allowed: false,
          code: "FOREIGN_IP",
          error: "ACCESS DENIED: Connections outside the permitted region or through VPN tunnels are restricted.",
        });
      }
    }

    return NextResponse.json({
      allowed: true,
      ip,
    });
  } catch (err: any) {
    return NextResponse.json({ allowed: true });
  }
}
