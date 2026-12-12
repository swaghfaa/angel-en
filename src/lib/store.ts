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
  /** Kode tamu dari link undangan (kosong untuk data lama). */
  code?: string;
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

/* ---------- Daftar tamu ----------
 * Setiap tamu punya kode acak. Link undangan memakai kode itu (?to=kode), bukan nama,
 * jadi link tidak bisa ditebak dan nama yang tidak terdaftar tidak membuka undangan. */
export type Guest = { code: string; name: string; at: number };

const GKEY = "inv:guests";
const SKEY = "inv:seen";
export const MAX_GUESTS = 1000;

export async function getGuest(code: string): Promise<Guest | null> {
  const s = await cmd<string | null>("HGET", GKEY, code);
  if (!s) return null;
  try {
    return JSON.parse(s) as Guest;
  } catch {
    return null;
  }
}

export async function listGuests(): Promise<Guest[]> {
  const flat = (await cmd<string[]>("HVALS", GKEY)) || [];
  const out: Guest[] = [];
  for (const s of flat) {
    try {
      out.push(JSON.parse(s) as Guest);
    } catch {
      /* lewati data rusak */
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

export async function addGuests(list: Guest[]) {
  if (!list.length) return;
  const n = await cmd<number>("HLEN", GKEY);
  if (n + list.length > MAX_GUESTS) throw new Error("full");
  const args: string[] = [];
  for (const g of list) args.push(g.code, JSON.stringify(g));
  await cmd("HSET", GKEY, ...args);
}

export async function removeGuest(code: string) {
  await cmd("HDEL", GKEY, code);
  await cmd("HDEL", SKEY, code);
}

/** Catat kapan undangan pertama kali dibuka (hanya yang pertama yang disimpan). */
export async function markSeen(code: string) {
  await cmd("HSETNX", SKEY, code, Date.now());
}

export async function listSeen(): Promise<Record<string, number>> {
  const flat = (await cmd<string[]>("HGETALL", SKEY)) || [];
  const out: Record<string, number> = {};
  for (let i = 0; i + 1 < flat.length; i += 2) out[flat[i]] = Number(flat[i + 1]);
  return out;
}
