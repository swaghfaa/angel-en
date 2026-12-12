import { NextRequest, NextResponse } from "next/server";
import { getGuest, markSeen, storeReady } from "@/lib/store";
import { clean, CODE_RE } from "@/lib/clean";

export const dynamic = "force-dynamic";

/** Dipanggil browser tamu saat undangan terbuka, supaya dashboard bisa menandai "sudah membuka". */
export async function POST(req: NextRequest) {
  if (!storeReady()) return NextResponse.json({ ok: false });
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const code = clean(b?.code, 40).toLowerCase();
  if (!CODE_RE.test(code)) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    if (await getGuest(code)) await markSeen(code);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
