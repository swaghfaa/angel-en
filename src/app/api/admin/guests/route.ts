import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { isAdmin } from "@/lib/auth";
import { addGuests, listGuests, listRsvp, listSeen, removeGuest, storeReady, type Guest } from "@/lib/store";
import { clean, CODE_RE } from "@/lib/clean";

export const dynamic = "force-dynamic";
const H = { "Cache-Control": "no-store" };
const ALPHA = "abcdefghjkmnpqrstuvwxyz23456789";
const newCode = () => Array.from({ length: 10 }, () => ALPHA[randomInt(ALPHA.length)]).join("");

const no = () => NextResponse.json({ error: "Belum masuk." }, { status: 401, headers: H });

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return no();
  if (!storeReady()) return NextResponse.json({ configured: false, items: [] }, { headers: H });
  try {
    const [guests, seen, rsvps] = await Promise.all([listGuests(), listSeen(), listRsvp()]);
    // konfirmasi terbaru per kode tamu (listRsvp sudah urut terbaru dulu)
    const last = new Map<string, { attend: string; count: number }>();
    for (const r of rsvps) if (r.code && !last.has(r.code)) last.set(r.code, { attend: r.attend, count: r.count });
    const items = guests.map((g) => ({ ...g, seen: seen[g.code] || 0, rsvp: last.get(g.code) || null }));
    return NextResponse.json({ configured: true, items }, { headers: H });
  } catch (e) {
    return NextResponse.json({ configured: true, items: [], error: (e as Error).message }, { status: 502, headers: H });
  }
}

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return no();
  if (!storeReady()) return NextResponse.json({ error: "Penyimpanan belum terhubung." }, { status: 503, headers: H });
  const b = (await req.json().catch(() => null)) as { names?: unknown } | null;
  const raw = Array.isArray(b?.names) ? (b!.names as unknown[]) : [];
  const names = raw.map((n) => clean(n, 80).replace(/\s+/g, " ")).filter(Boolean).slice(0, 200);
  if (!names.length) return NextResponse.json({ error: "Tulis minimal satu nama." }, { status: 400, headers: H });
  try {
    const have = new Set((await listGuests()).map((g) => g.name.toLowerCase()));
    const now = Date.now();
    const add: Guest[] = [];
    let skipped = 0;
    for (const n of names) {
      const k = n.toLowerCase();
      if (have.has(k)) {
        skipped++;
        continue;
      }
      have.add(k);
      add.push({ code: newCode(), name: n, at: now + add.length });
    }
    await addGuests(add);
    return NextResponse.json({ ok: true, added: add.length, skipped }, { headers: H });
  } catch (e) {
    const full = (e as Error).message === "full";
    return NextResponse.json({ error: full ? "Daftar penuh (maksimal 1000 tamu)." : (e as Error).message }, { status: full ? 507 : 502, headers: H });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdmin(req)) return no();
  const code = (req.nextUrl.searchParams.get("code") || "").toLowerCase();
  if (!CODE_RE.test(code)) return NextResponse.json({ error: "Kode tidak valid." }, { status: 400, headers: H });
  if (!storeReady()) return NextResponse.json({ error: "Penyimpanan belum terhubung." }, { status: 503, headers: H });
  try {
    await removeGuest(code);
    return NextResponse.json({ ok: true }, { headers: H });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502, headers: H });
  }
}
