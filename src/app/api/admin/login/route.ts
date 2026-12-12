import { NextRequest, NextResponse } from "next/server";
import { COOKIE, authMode, checkPassword, cookieOptions, makeToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const mode = authMode();
  if (mode === "disabled") return NextResponse.json({ error: "ADMIN_PASSWORD belum diisi di server." }, { status: 503 });
  if (mode === "open") return NextResponse.json({ ok: true });
  const body = (await req.json().catch(() => ({}))) as { password?: unknown };
  const pw = typeof body.password === "string" ? body.password.slice(0, 200) : "";
  // jeda kecil agar tebak-tebakan password lambat
  await new Promise((r) => setTimeout(r, 600));
  if (!checkPassword(pw)) return NextResponse.json({ error: "Kata sandi salah." }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, makeToken(), cookieOptions());
  return res;
}
