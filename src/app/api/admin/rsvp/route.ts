import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { listRsvp, removeRsvp, storeReady } from "@/lib/store";

export const dynamic = "force-dynamic";
const H = { "Cache-Control": "no-store" };

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Belum masuk." }, { status: 401, headers: H });
  if (!storeReady()) return NextResponse.json({ configured: false, items: [] }, { headers: H });
  try {
    return NextResponse.json({ configured: true, items: await listRsvp() }, { headers: H });
  } catch (e) {
    return NextResponse.json({ configured: true, items: [], error: (e as Error).message }, { status: 502, headers: H });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Belum masuk." }, { status: 401, headers: H });
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!/^[a-zA-Z0-9-]{8,64}$/.test(id)) return NextResponse.json({ error: "ID tidak valid." }, { status: 400, headers: H });
  if (!storeReady()) return NextResponse.json({ error: "Penyimpanan belum terhubung." }, { status: 503, headers: H });
  try {
    await removeRsvp(id);
    return NextResponse.json({ ok: true }, { headers: H });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502, headers: H });
  }
}
