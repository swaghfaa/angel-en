import type { Config } from "./types";

export type DateParts = { ms: number; long: string; short: string; wd: string; day: string; month: string; year: string };

/** Mengurai "YYYY-MM-DDTHH:mm" sebagai waktu WIB. */
export function dparts(str: string): DateParts {
  let t = new Date(`${str || "2026-12-27T10:00"}:00+07:00`);
  if (isNaN(t.getTime())) t = new Date("2026-12-27T10:00:00+07:00");
  const o: Record<string, number> = {};
  new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", year: "numeric", month: "numeric", day: "numeric" })
    .formatToParts(t)
    .forEach((p) => {
      if (p.type !== "literal") o[p.type] = +p.value;
    });
  const long = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(t);
  const monthName = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", month: "long" }).format(t);
  const wd = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", weekday: "long" }).format(t);
  const z = (n: number) => (n < 10 ? "0" + n : "" + n);
  return {
    ms: t.getTime(),
    long,
    short: `${z(o.day)} · ${z(o.month)} · ${o.year}`,
    wd,
    day: z(o.day),
    month: monthName,
    year: String(o.year),
  };
}

export function calendarUrl(c: Config): string {
  const d = dparts(c.event.date);
  const f = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const title = `Pernikahan ${c.bride.nick} & ${c.groom.nick}`;
  return (
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    `&text=${encodeURIComponent(title)}` +
    `&dates=${f(d.ms)}/${f(d.ms + 4 * 3600 * 1000)}` +
    `&location=${encodeURIComponent(`${c.event.venue}, ${c.event.address}`)}` +
    `&details=${encodeURIComponent(`Akad ${c.event.akadTime}. Resepsi ${c.event.resTime}.`)}`
  );
}

export const waNumber = (v: string) => String(v || "").replace(/\D/g, "");
export const isHttps = (v: string) => /^https:\/\//.test(v || "");
