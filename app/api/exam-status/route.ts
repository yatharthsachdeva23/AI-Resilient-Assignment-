import { NextResponse } from "next/server";
import { Storage } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const locked = await Storage.getExamLocked();
    return NextResponse.json(
      {
        locked,
        timestamp: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { locked: false, timestamp: new Date().toISOString() },
      { status: 200 }
    );
  }
}
