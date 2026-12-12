import type { Config } from "./types";

export type DateParts = { ms: number; long: string; short: string; wd: string; day: string; month: string; year: string };

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Mengurai "YYYY-MM-DDTHH:mm" sebagai waktu WIB (UTC+7), dengan nama hari dan bulan dalam bahasa Inggris. */
export function dparts(str: string): DateParts {
  let t = new Date(`${str || "2026-12-27T10:00"}:00+07:00`);
  if (isNaN(t.getTime())) t = new Date("2026-12-27T10:00:00+07:00");
  const w = new Date(t.getTime() + 7 * 3600 * 1000);
  const y = w.getUTCFullYear();
  const m = w.getUTCMonth();
  const d = w.getUTCDate();
  const wd = WEEKDAYS[w.getUTCDay()];
  const z = (n: number) => (n < 10 ? "0" + n : "" + n);
  return {
    ms: t.getTime(),
    long: `${wd}, ${d} ${MONTHS[m]} ${y}`,
    short: `${z(d)} · ${z(m + 1)} · ${y}`,
    wd,
    day: z(d),
    month: MONTHS[m],
    year: String(y),
  };
}

export function calendarUrl(c: Config): string {
  const d = dparts(c.event.date);
  const f = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const title = `Wedding of ${c.bride.nick} & ${c.groom.nick}`;
  return (
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    `&text=${encodeURIComponent(title)}` +
    `&dates=${f(d.ms)}/${f(d.ms + 4 * 3600 * 1000)}` +
    `&location=${encodeURIComponent(`${c.event.venue}, ${c.event.address}`)}` +
    `&details=${encodeURIComponent(`Ceremony ${c.event.akadTime}. Reception ${c.event.resTime}.`)}`
  );
}

export const waNumber = (v: string) => String(v || "").replace(/\D/g, "");
export const isHttps = (v: string) => /^https:\/\//.test(v || "");
