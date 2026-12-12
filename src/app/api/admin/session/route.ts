import { NextRequest, NextResponse } from "next/server";
import { authMode, isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return NextResponse.json({ mode: authMode(), ok: isAdmin(req) }, { headers: { "Cache-Control": "no-store" } });
}
