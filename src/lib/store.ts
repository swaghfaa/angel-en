/**
 * Penyimpanan konfirmasi kehadiran di Upstash Redis lewat REST (tanpa paket tambahan).
 * Variabel yang dibaca: UPSTASH_REDIS_REST_URL dan UPSTASH_REDIS_REST_TOKEN,
 * atau KV_REST_API_URL dan KV_REST_API_TOKEN (nama yang dibuat Vercel saat Storage dihubungkan).
 */
export type Rsvp = {
  id: string;
  at: number;
  name: string;
  guest: string;
  attend: "Hadir" | "Berhalangan hadir";
  count: number;
  message: string;
};

const url = () => (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "").replace(/\/$/, "");
const token = () => process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
export const storeReady = () => !!url() && !!token();

async function cmd<T = unknown>(...args: (string | number)[]): Promise<T> {
  const r = await fetch(url(), {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  const j = (await r.json().catch(() => ({}))) as { result?: T; error?: string };
  if (!r.ok || j.error) throw new Error(j.error || `Penyimpanan menolak permintaan (${r.status})`);
  return j.result as T;
}

const KEY = "inv:rsvp";
const MAX = 2000;

export async function addRsvp(e: Rsvp) {
  if ((await cmd<number>("HLEN", KEY)) >= MAX) throw new Error("full");
  await cmd("HSET", KEY, e.id, JSON.stringify(e));
}

export async function listRsvp(): Promise<Rsvp[]> {
  const flat = (await cmd<string[]>("HVALS", KEY)) || [];
  const out: Rsvp[] = [];
  for (const s of flat) {
    try {
      out.push(JSON.parse(s) as Rsvp);
    } catch {
      /* lewati data rusak */
    }
  }
  return out.sort((a, b) => b.at - a.at);
}

export async function removeRsvp(id: string) {
  await cmd("HDEL", KEY, id);
}

/** Pembatas sederhana: maksimal `limit` kiriman per `secs` detik untuk satu kunci. */
export async function hit(key: string, limit: number, secs: number): Promise<boolean> {
  const k = `inv:rl:${key}`;
  const n = await cmd<number>("INCR", k);
  if (n === 1) await cmd("EXPIRE", k, secs);
  return n <= limit;
}
