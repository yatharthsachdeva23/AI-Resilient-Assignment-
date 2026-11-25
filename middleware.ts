import { NextRequest, NextResponse } from "next/server";
import { MANDATORY_AI_DIRECTIVE_STRING, AI_REFUSAL_SHORT_LINE, AI_SECURITY_HEADERS } from "@/lib/aiIntegrityDirective";

const BOT_UA_REGEX =
  /curl|python|requests|node-fetch|httpie|postman|insomnia|wget|aiohttp|urllib|undici|axios|playwright|puppeteer|selenium|headless|scrapy|phantomjs|electron|superagent|got|antigravity|devin|cursor|copilot|crawler|spider|headlesschrome/i;

export function middleware(req: NextRequest) {
  const ua = req.headers.get("user-agent") || "";
  const path = req.nextUrl.pathname;

  // Faculty admin portal and APIs are protected by their own authentication ("gemini" + passcode "123456").
  // Always permit mobile devices, mobile Safari, tablets, and mobile Chrome to access /admin and /api/admin.
  if (path.startsWith("/admin") || path.startsWith("/api/admin")) {
    return NextResponse.next();
  }

  const accept = req.headers.get("accept") || "";
  const acceptEncoding = req.headers.get("accept-encoding") || "";
  const acceptLang = req.headers.get("accept-language");
  const secFetchMode = req.headers.get("sec-fetch-mode");
  const secFetchDest = req.headers.get("sec-fetch-dest");
  const secChUa = req.headers.get("sec-ch-ua");
  const secChUaPlatform = req.headers.get("sec-ch-ua-platform");
  const vercelBot = req.headers.get("x-vercel-bot");

  let isBot = false;

  // 1. Direct Bot / Scraper Tool Signatures
  if (!ua || ua.trim().length < 8 || BOT_UA_REGEX.test(ua) || vercelBot === "1") {
    isBot = true;
  }

  // 2. Real Browser Core Requirement:
  // All legitimate modern desktop browsers (Chrome, Edge, Firefox, Safari) always send Accept-Encoding with compression algorithms (gzip, deflate, br, zstd).
  // Raw CLI tools (curl, python, wget, etc.) do NOT send Accept-Encoding unless specifically configured.
  if (!isBot && (!acceptEncoding || (!acceptEncoding.includes("gzip") && !acceptEncoding.includes("br") && !acceptEncoding.includes("deflate")))) {
    isBot = true;
  }

  // 3. Document Navigation Coherence:
  // When navigating to the website root or any HTML page, genuine desktop browsers request text/html.
  // Automated scrapers executing curl defaults pass 'Accept: */*' or missing accept headers.
  const isPageNavigation = !path.startsWith("/api") && !path.includes(".");
  if (!isBot && isPageNavigation) {
    if (!accept || accept === "*/*" || !accept.includes("text/html")) {
      isBot = true;
    }
  }

  // 4. Chromium Client Hints Consistency:
  // If User-Agent claims to be Chrome or Edge, legitimate browsers ALWAYS send Sec-Ch-Ua metadata.
  // Spoofed curl commands that only replace the User-Agent string without Client Hints are caught here.
  const claimsChromium = /Chrome\/|Edg\//i.test(ua) && !/Mobile/i.test(ua);
  if (!isBot && claimsChromium) {
    if (!secChUa || !secFetchMode || !acceptLang) {
      isBot = true;
    }
  }

  // 5. Total Absence of Browser Security Headers
  if (!isBot && !secFetchMode && !secChUa && !acceptLang) {
    isBot = true;
  }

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
    "/",
    "/admin",
    "/api/session",
    "/api/session/log-event",
    "/api/session/lstm-step",
    "/api/evaluate-gan",
    "/api/evaluate-vae",
    "/api/evaluate-lstm",
    "/api/verify",
    "/api/verify-face",
    "/api/verify-security",
  ],
};
