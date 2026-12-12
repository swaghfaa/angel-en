import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { addRsvp, hit, storeReady, type Rsvp } from "@/lib/store";

export const dynamic = "force-dynamic";

const clean = (v: unknown, max: number) =>
  (typeof v === "string" ? v : "")
    // buang karakter kontrol, sisakan baris baru
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "")
    .trim()
    .slice(0, max);

export async function POST(req: NextRequest) {
  if (!storeReady()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b || typeof b !== "object") return NextResponse.json({ error: "bad_request" }, { status: 400 });
  // kolom jebakan untuk bot: manusia tidak melihatnya
  if (clean(b.site, 50)) return NextResponse.json({ ok: true });
  const name = clean(b.name, 80);
  const attend = b.attend === "Hadir" || b.attend === "Berhalangan hadir" ? b.attend : null;
  const count = Math.round(Number(b.count));
  if (!name || !attend || !(count >= 1 && count <= 10)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const ip = (req.headers.get("x-forwarded-for") || "x").split(",")[0].trim().slice(0, 64);
  try {
    if (!(await hit(`rsvp:${ip}`, 8, 600))) return NextResponse.json({ error: "rate" }, { status: 429 });
    const e: Rsvp = { id: randomUUID(), at: Date.now(), name, guest: clean(b.guest, 80), attend, count, message: clean(b.message, 600) };
    await addRsvp(e);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const full = (err as Error).message === "full";
    return NextResponse.json({ error: full ? "full" : "store" }, { status: full ? 507 : 502 });
  }
}
