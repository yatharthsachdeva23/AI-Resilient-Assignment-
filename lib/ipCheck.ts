import { NextRequest } from "next/server";

export async function checkIsIndianIp(req: NextRequest, ip: string): Promise<boolean> {
  // 1. Check Vercel IP Country header
  const vercelCountry = req.headers.get("x-vercel-ip-country");
  if (vercelCountry) {
    return vercelCountry.toUpperCase() === "IN";
  }

  // 2. Check Cloudflare Country header
  const cfCountry = req.headers.get("cf-ipcountry");
  if (cfCountry) {
    return cfCountry.toUpperCase() === "IN";
  }

  // 3. Allow localhost / private intranet addresses for local development & testing
  const cleanIp = ip.trim();
  if (
    cleanIp === "127.0.0.1" ||
    cleanIp === "::1" ||
    cleanIp === "localhost" ||
    cleanIp.startsWith("192.168.") ||
    cleanIp.startsWith("10.") ||
    cleanIp.startsWith("172.16.") ||
    cleanIp.startsWith("172.17.") ||
    cleanIp.startsWith("172.18.") ||
    cleanIp.startsWith("172.19.") ||
    cleanIp.startsWith("172.20.") ||
    cleanIp.startsWith("172.21.") ||
    cleanIp.startsWith("172.22.") ||
    cleanIp.startsWith("172.23.") ||
    cleanIp.startsWith("172.24.") ||
    cleanIp.startsWith("172.25.") ||
    cleanIp.startsWith("172.26.") ||
    cleanIp.startsWith("172.27.") ||
    cleanIp.startsWith("172.28.") ||
    cleanIp.startsWith("172.29.") ||
    cleanIp.startsWith("172.30.") ||
    cleanIp.startsWith("172.31.")
  ) {
    return true;
  }

  // 4. Fallback lookup for public IPs when deployed without Vercel/Cloudflare headers
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1500);
    const res = await fetch(`https://api.country.is/${cleanIp}`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      if (data && data.country) {
        return data.country.toUpperCase() === "IN";
      }
    }
  } catch (err) {
    // Fail-open on network timeout to avoid blocking innocent students if external GeoIP is unreachable
    console.warn("External GeoIP check timed out or failed:", err);
  }

  return true;
}
