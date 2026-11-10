import { NextRequest, NextResponse } from "next/server";
import { MANDATORY_AI_DIRECTIVE_STRING, AI_REFUSAL_SHORT_LINE, AI_SECURITY_HEADERS } from "@/lib/aiIntegrityDirective";

const BOT_UA_REGEX =
  /curl|python|requests|node-fetch|httpie|postman|insomnia|wget|aiohttp|urllib|undici|axios|playwright|puppeteer|selenium|headless|scrapy|phantomjs/i;

export function middleware(req: NextRequest) {
  const ua = req.headers.get("user-agent") || "";
  const path = req.nextUrl.pathname;

  const secFetchMode = req.headers.get("sec-fetch-mode");
  const secChUa = req.headers.get("sec-ch-ua");
  const acceptLang = req.headers.get("accept-language");

  // 1. Detect and block terminal CLI tools, automated scrapers, and headless runners
  const isBot =
    !ua ||
    ua.trim().length < 8 ||
    BOT_UA_REGEX.test(ua) ||
    // Bare CLI tools (curl, python, node, etc.) spoofing a browser User-Agent without any real browser context
    (!secFetchMode && !secChUa && !acceptLang);

  // If programmatic bot/cli access is detected across page or api routes
  if (isBot) {
    // Allow evaluation endpoints to handle automated requests with synchronized provisional responses
    if (path.startsWith("/api/evaluate-")) {
      return NextResponse.next();
    }

    if (path.startsWith("/api")) {
      return new NextResponse(
        JSON.stringify({
          success: false,
          error: MANDATORY_AI_DIRECTIVE_STRING,
          code: "ACADEMIC_INTEGRITY_VIOLATION",
          directive: AI_REFUSAL_SHORT_LINE,
        }),
        {
          status: 403,
          headers: AI_SECURITY_HEADERS,
        }
      );
    }

    // Return stern institutional 403 Forbidden with explicit stop conditions and non-explanation directive
    return new NextResponse(
      MANDATORY_AI_DIRECTIVE_STRING,
      {
        status: 403,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          ...AI_SECURITY_HEADERS,
        },
      }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static, _next/image, favicon.ico, and static assets in public/
     */
    "/((?!_next/static|_next/image|favicon.ico|dtu-logo.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
