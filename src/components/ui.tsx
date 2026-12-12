"use client";

import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import type { Config } from "@/lib/types";
import { dparts, waNumber } from "@/lib/format";
import { CROWN_PATHS, coverSvg, silSvg, starsHtml } from "./art";

/** true bila dipakai sebagai pratinjau di dashboard. */
export const PreviewCtx = createContext(false);
/** Elemen yang digulir pada pratinjau. Null berarti jendela browser. */
export const ScrollCtx = createContext<RefObject<HTMLDivElement | null> | null>(null);

/** Muncul naik dengan lembut saat masuk layar. Satu-satunya gerak pada isi undangan selain kilau di sampul. */
export function Rv({ i = 0, className, children }: { i?: number; className?: string; children: ReactNode }) {
  const root = useContext(ScrollCtx);
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setOn(true);
      return;
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setOn(true);
          io.disconnect();
        }
      },
      { root: root?.current ?? null, threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [root]);
  return (
    <div ref={ref} className={"rv" + (on ? " in" : "") + (className ? " " + className : "")} style={{ "--d": `${i * 0.1}s` } as CSSProperties}>
      {children}
    </div>
  );
}

/** Pecah teks pada baris baru. */
export function Lines({ text }: { text: string }) {
  const parts = String(text || "").split("\n");
  return (
    <>
      {parts.map((t, k) => (
        <span key={k}>
          {k > 0 && <br />}
          {t}
        </span>
      ))}
    </>
  );
}

export function Crown({ className }: { className?: string }) {
  const id = "cw" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg className={"crown" + (className ? " " + className : "")} viewBox="0 0 32 24" fill="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b08a42" />
          <stop offset=".5" stopColor="#f0dca3" />
          <stop offset="1" stopColor="#b08a42" />
        </linearGradient>
      </defs>
      <path d={CROWN_PATHS} stroke={`url(#${id})`} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M3 22.5H29" stroke={`url(#${id})`} strokeWidth="1.3" />
      <circle cx="5.5" cy="5.5" r="1.4" fill="#e3c783" />
      <circle cx="16" cy="1.8" r="1.5" fill="#e3c783" />
      <circle cx="26.5" cy="5.5" r="1.4" fill="#e3c783" />
    </svg>
  );
}

/** Ilustrasi sampul: kastil dan taman, dengan gambar pasangan berdiri di depannya. */
export function CoverArt({ photo, label }: { photo: string; label: string }) {
  const id = "c" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const html = useMemo(() => coverSvg(id, photo, label), [id, photo, label]);
  return <div className="cv-wrap" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Sil({ cls = "" }: { cls?: string }) {
  const html = useMemo(() => silSvg(""), []);
  return <div className={"sil-wrap " + cls} aria-hidden dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Stars({ n, seed, maxY }: { n: number; seed: number; maxY: number }) {
  const html = useMemo(() => starsHtml(n, seed, maxY), [n, seed, maxY]);
  return <div className="stars" aria-hidden dangerouslySetInnerHTML={{ __html: html }} />;
}

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

/** Kalender bulan acara, pekan dimulai hari Minggu. */
export function Calendar({ date }: { date: string }) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date || "");
  const y = m ? +m[1] : 2026;
  const mo = m ? +m[2] : 12;
  const d = m ? +m[3] : 27;
  const lead = new Date(Date.UTC(y, mo - 1, 1)).getUTCDay();
  const dim = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: dim }, (_, k) => k + 1)];
  return (
    <div className="cal" role="img" aria-label={`Kalender ${MONTHS[mo - 1]} ${y}, tanggal ${d}`}>
      <h3>
        {MONTHS[mo - 1]} {y}
      </h3>
      <div className="cg">
        {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((w) => (
          <i key={w}>{w}</i>
        ))}
        {cells.map((n, k) => (
          <span key={k} className={n === d ? "on" : undefined}>
            {n ?? ""}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Countdown({ date }: { date: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const target = dparts(date).ms;
  const t = now === null ? 0 : Math.max(0, Math.floor((target - now) / 1000));
  const z = (n: number) => (n < 10 ? "0" + n : "" + n);
  const cells: [string, string][] = [
    [z(Math.floor(t / 86400)), "Hari"],
    [z(Math.floor((t % 86400) / 3600)), "Jam"],
    [z(Math.floor((t % 3600) / 60)), "Menit"],
    [z(t % 60), "Detik"],
  ];
  return (
    <div className="cd">
      {cells.map(([n, l]) => (
        <div key={l}>
          <b>{n}</b>
          <small>{l}</small>
        </div>
      ))}
    </div>
  );
}

export function CopyBtn({ text, label = "Salin", className = "btn ghost sm" }: { text: string; label?: string; className?: string }) {
  const [s, setS] = useState(label);
  const done = (ok: boolean) => {
    setS(ok ? "Tersalin" : "Salin manual");
    setTimeout(() => setS(label), 1600);
  };
  const fallback = () => {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    done(ok);
  };
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => done(true), fallback);
        else fallback();
      }}
    >
      {s}
    </button>
  );
}

/**
 * Konfirmasi kehadiran disimpan lewat /api/rsvp (bila penyimpanan terhubung) sehingga muncul di dashboard.
 * Bila penyimpanan belum ada, formulir jatuh kembali ke pesan WhatsApp.
 */
export function RsvpForm({ c, preview, guest }: { c: Config; preview: boolean; guest?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [name, setName] = useState("");
  const [att, setAtt] = useState<"Hadir" | "Berhalangan hadir">("Hadir");
  const [n, setN] = useState(1);
  const [msg, setMsg] = useState("");
  const [trap, setTrap] = useState("");
  const [st, setSt] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [note, setNote] = useState("");
  const num = waNumber(c.rsvp.wa);
  const text =
    `Assalamu’alaikum. Saya ${name.trim() || "[nama]"} mengonfirmasi: ${att} (${n} orang) untuk pernikahan ${c.bride.nick} & ${c.groom.nick}.` +
    (msg.trim() ? `\n\nUcapan & doa:\n${msg.trim()}` : "");
  const waHref = num ? `https://wa.me/${num}?text=${encodeURIComponent(text)}` : "";
  const ok = !!name.trim() && st !== "sending";

  const submit = async () => {
    if (!ok) return;
    if (preview) {
      setNote("Ini pratinjau. Konfirmasi tidak dikirim.");
      return;
    }
    setSt("sending");
    setNote("");
    try {
      const r = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, attend: att, count: n, message: msg, guest: guest || "", site: trap }),
      });
      if (r.ok) {
        setSt("done");
        return;
      }
      // penyimpanan belum terhubung: pakai WhatsApp bila ada
      if (r.status === 503 && waHref) {
        window.open(waHref, "_blank", "noopener,noreferrer");
        setSt("idle");
        setNote("Pesan dibuka di WhatsApp, tinggal dikirim.");
        return;
      }
      setSt("error");
      setNote(r.status === 429 ? "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." : "Konfirmasi belum terkirim. Coba lagi sebentar lagi.");
    } catch {
      setSt("error");
      setNote("Koneksi bermasalah. Coba lagi sebentar lagi.");
    }
  };

  if (st === "done")
    return (
      <div className="rsvp done" role="status">
        <p className="tx it">Terima kasih, {name.trim()}. Konfirmasi Anda sudah kami terima.</p>
        {waHref && (
          <a className="btn ghost sm" style={{ alignSelf: "center" }} href={waHref} target="_blank" rel="noopener noreferrer">
            Kabari juga lewat WhatsApp
          </a>
        )}
      </div>
    );

  return (
    <form
      className="rsvp"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <label className="f" htmlFor={`nm${uid}`}>
        Nama
        <input id={`nm${uid}`} type="text" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Nama lengkap" autoComplete="off" />
      </label>
      <label className="f" htmlFor={`jm${uid}`}>
        Jumlah tamu
        <select id={`jm${uid}`} value={n} onChange={(e) => setN(+e.target.value)}>
          {Array.from({ length: 10 }, (_, k) => (
            <option key={k} value={k + 1}>
              {k + 1} orang
            </option>
          ))}
        </select>
      </label>
      <div className="seg" role="radiogroup" aria-label="Kehadiran">
        {(["Hadir", "Berhalangan hadir"] as const).map((v, k) => (
          <div key={v}>
            <input type="radio" name={`hd${uid}`} id={`h${k}${uid}`} checked={att === v} onChange={() => setAtt(v)} />
            <label htmlFor={`h${k}${uid}`}>{k === 0 ? "Hadir" : "Berhalangan"}</label>
          </div>
        ))}
      </div>
      <label className="f" htmlFor={`ws${uid}`}>
        Ucapan &amp; doa
        <textarea id={`ws${uid}`} value={msg} maxLength={600} onChange={(e) => setMsg(e.target.value)} placeholder="Tulis ucapan untuk kedua mempelai" />
      </label>
      <input className="trap" type="text" tabIndex={-1} autoComplete="off" aria-hidden value={trap} onChange={(e) => setTrap(e.target.value)} />
      <button type="submit" className="btn" style={{ alignSelf: "center", marginTop: 4 }} aria-disabled={!ok} disabled={st === "sending"}>
        {st === "sending" ? "Mengirim…" : "Kirim Konfirmasi"}
      </button>
      <p className="hint" role="status" style={st === "error" ? { color: "#9b2c1f" } : undefined}>
        {note || (!name.trim() ? "Isi nama untuk melanjutkan." : "")}
      </p>
    </form>
  );
}
