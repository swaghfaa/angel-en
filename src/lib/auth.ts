import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export const COOKIE = "inv_admin";
const DAYS = 7;

const password = () => process.env.ADMIN_PASSWORD || "";
const secret = () => process.env.ADMIN_SECRET || password();
const isProd = () => process.env.NODE_ENV === "production";

/** Di mode dev tanpa ADMIN_PASSWORD dashboard terbuka, supaya mudah dicoba. Di produksi dashboard tertutup sampai password diisi. */
export const authMode = (): "password" | "open" | "disabled" => (password() ? "password" : isProd() ? "disabled" : "open");

const sign = (exp: string) => createHmac("sha256", secret()).update("inv-admin." + exp).digest("hex");

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const checkPassword = (input: string) => !!password() && same(createHmac("sha256", "k").update(input).digest("hex"), createHmac("sha256", "k").update(password()).digest("hex"));

export function makeToken() {
  const exp = String(Date.now() + DAYS * 86400_000);
  return `${exp}.${sign(exp)}`;
}

export function cookieOptions() {
  return { httpOnly: true, sameSite: "strict" as const, secure: isProd(), path: "/", maxAge: DAYS * 86400 };
}

export function isAdmin(req: NextRequest): boolean {
  const mode = authMode();
  if (mode === "open") return true;
  if (mode === "disabled") return false;
  const t = req.cookies.get(COOKIE)?.value || "";
  const i = t.indexOf(".");
  if (i < 1) return false;
  const exp = t.slice(0, i);
  if (!(Number(exp) > Date.now())) return false;
  return same(t.slice(i + 1), sign(exp));
}
