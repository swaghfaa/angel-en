"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Invitation from "./Invitation";
import { CopyBtn } from "./ui";
import type { Config } from "@/lib/types";
import type { Rsvp } from "@/lib/store";
import { putFile, textToB64, type GH } from "@/lib/github";

const DRAFT_KEY = "inv-draft-v4";
const GH_KEY = "inv-gh-v1";

/** Tiga gambar yang bisa diganti dari dashboard: field di config, nama dasar file di folder public, dan jenisnya. */
type ImgKey = "photo" | "bride.photo" | "groom.photo";
const IMGS: { key: ImgKey; base: string; kind: "cover" | "face"; title: string; slide: number; help: string }[] = [
  { key: "photo", base: "pasangan", kind: "cover", title: "Gambar sampul", slide: 0, help: "Gambar pasangan berdiri penuh, latar transparan (PNG atau WebP). Dikecilkan otomatis dan transparansinya dipertahankan." },
  { key: "bride.photo", base: "foto-elsa", kind: "face", title: "Foto mempelai wanita", slide: 3, help: "Foto setengah badan atau wajah. Dipotong otomatis ke bingkai lengkung." },
  { key: "groom.photo", base: "foto-angga", kind: "face", title: "Foto mempelai pria", slide: 3, help: "Foto setengah badan atau wajah. Dipotong otomatis ke bingkai lengkung." },
];
const extOf = (dataUrl: string) => (/^data:image\/(png|webp|jpeg)/.exec(dataUrl)?.[1] ?? "jpeg").replace("jpeg", "jpg");

type Tab = "mempelai" | "acara" | "teks" | "cerita" | "hadiah" | "konfirmasi" | "tamu" | "terbit";
const TAB_LIST: [Tab, string, number][] = [
  ["mempelai", "Mempelai & foto", 3],
  ["acara", "Acara", 5],
  ["teks", "Teks", 1],
  ["cerita", "Cerita", 6],
  ["hadiah", "Hadiah & musik", 8],
  ["konfirmasi", "Konfirmasi", 7],
  ["tamu", "Tamu & bagikan", 0],
  ["terbit", "Terbitkan", 0],
];

function getp(o: unknown, p: string): unknown {
  return p.split(".").reduce<unknown>((a, k) => (a == null ? a : (a as Record<string, unknown>)[k]), o);
}
function withp(o: Config, p: string, v: unknown): Config {
  const n = JSON.parse(JSON.stringify(o)) as Config;
  const keys = p.split(".");
  const last = keys.pop() as string;
  const t = keys.reduce<Record<string, unknown>>((a, k) => a[k] as Record<string, unknown>, n as unknown as Record<string, unknown>);
  t[last] = v;
  return n;
}

function downloadBlob(name: string, blob: Blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function resizePhoto(file: File, kind: "cover" | "face"): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error("Gambar tidak bisa dibaca"));
    fr.onload = () => {
      const im = new Image();
      im.onerror = () => reject(new Error("Gambar tidak bisa dibaca"));
      im.onload = () => {
        const max = kind === "cover" ? 1300 : 800;
        const sc = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.round(im.width * sc);
        c.height = Math.round(im.height * sc);
        const g = c.getContext("2d")!;
        if (kind === "face") {
          g.fillStyle = "#fff";
          g.fillRect(0, 0, c.width, c.height);
        }
        g.drawImage(im, 0, 0, c.width, c.height);
        if (kind === "face") return resolve(c.toDataURL("image/jpeg", 0.88));
        // Sampul memakai latar transparan: WebP, atau PNG bila browser tidak bisa membuat WebP.
        const w = c.toDataURL("image/webp", 0.9);
        resolve(w.startsWith("data:image/webp") ? w : c.toDataURL("image/png"));
      };
      im.src = fr.result as string;
    };
    fr.readAsDataURL(file);
  });
}

function ImgPick({ m, src, onFile }: { m: (typeof IMGS)[number]; src: string; onFile: (f?: File) => void }) {
  return (
    <div className="photo">
      <div className={"th" + (m.kind === "cover" ? " cut" : "")} style={{ backgroundImage: src ? `url(${src})` : undefined }} />
      <div>
        <label className="abtn dk" style={{ cursor: "pointer" }}>
          {src ? "Ganti gambar" : "Pilih gambar"}
          <input type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        <p className="note2" style={{ marginTop: 8 }}>
          {m.help}
        </p>
      </div>
    </div>
  );
}

type FProps = {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  rows?: number;
  type?: string;
  hint?: string;
  ph?: string;
  wide?: boolean;
  dir?: "rtl";
  extra?: Record<string, string | number>;
};
function F({ label, value, onChange, rows, type = "text", hint, ph, wide, dir, extra }: FProps) {
  const id = useMemo(() => "f_" + Math.random().toString(36).slice(2, 8), []);
  return (
    <div className={"fld" + (wide ? " w" : "")}>
      <label htmlFor={id}>{label}</label>
      {rows ? (
        <textarea id={id} rows={rows} value={value} dir={dir} placeholder={ph} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} type={type} value={value} placeholder={ph} onChange={(e) => onChange(e.target.value)} {...extra} />
      )}
      {hint && <small>{hint}</small>}
    </div>
  );
}

function Grp({ title, slide, sub, children }: { title: string; slide?: number; sub?: string; children: ReactNode }) {
  return (
    <div className="grp" data-slide={slide}>
      <h4>{title}</h4>
      {sub && <p className="sub2">{sub}</p>}
      {children}
    </div>
  );
}

const bufToB64 = (buf: ArrayBuffer) => {
  const u = new Uint8Array(buf);
  let r = "";
  for (let i = 0; i < u.length; i += 0x8000) r += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(r);
};

const csvCell = (v: string | number) => {
  let t = String(v).replace(/\r?\n/g, " ");
  // cegah rumus di Excel/Sheets bila ucapan diawali = + - @
  if (/^[=+\-@\t]/.test(t)) t = "'" + t;
  return `"${t.replace(/"/g, '""')}"`;
};
const when = (at: number) =>
  new Date(at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " WIB";

/** Daftar konfirmasi yang dikirim tamu. Datanya diambil dari server, hanya bisa dibuka setelah masuk. */
function RsvpList({ onAuthLost }: { onAuthLost: () => void }) {
  const [items, setItems] = useState<Rsvp[]>([]);
  const [state, setState] = useState<"load" | "ok" | "off" | "err">("load");
  const [q, setQ] = useState("");
  const [sure, setSure] = useState("");
  const [msg, setMsg] = useState("");

  const load = async () => {
    setState("load");
    try {
      const r = await fetch("/api/admin/rsvp", { cache: "no-store" });
      if (r.status === 401) return onAuthLost();
      const j = (await r.json()) as { configured?: boolean; items?: Rsvp[]; error?: string };
      if (j.configured === false) return setState("off");
      if (!r.ok) {
        setMsg(j.error || "Gagal memuat.");
        return setState("err");
      }
      setItems(j.items || []);
      setState("ok");
    } catch {
      setMsg("Koneksi bermasalah.");
      setState("err");
    }
  };
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const remove = async (id: string) => {
    const r = await fetch(`/api/admin/rsvp?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (r.status === 401) return onAuthLost();
    if (r.ok) setItems((a) => a.filter((x) => x.id !== id));
    setSure("");
  };

  const hadir = items.filter((x) => x.attend === "Hadir");
  const orang = hadir.reduce((n, x) => n + x.count, 0);
  const tidak = items.length - hadir.length;
  const f = q.trim().toLowerCase();
  const shown = f ? items.filter((x) => (x.name + " " + x.guest + " " + x.message).toLowerCase().includes(f)) : items;

  const exportCsv = () => {
    const head = ["Waktu (WIB)", "Nama", "Undangan untuk", "Kehadiran", "Jumlah orang", "Ucapan"];
    const rows = items.map((x) => [when(x.at), x.name, x.guest, x.attend, x.count, x.message].map(csvCell).join(","));
    downloadBlob("konfirmasi-tamu.csv", new Blob(["\ufeff" + [head.map(csvCell).join(","), ...rows].join("\r\n")], { type: "text/csv;charset=utf-8" }));
  };

  if (state === "off")
    return (
      <Grp title="Penyimpanan belum terhubung" sub="Konfirmasi tamu baru bisa disimpan dan dilihat di sini setelah penyimpanan Upstash Redis dihubungkan di Vercel.">
        <ol className="note2" style={{ paddingLeft: 18, display: "grid", gap: 6 }}>
          <li>Buka proyek di Vercel, tab Storage, lalu Create Database dan pilih Upstash for Redis (paket gratis cukup).</li>
          <li>Hubungkan ke proyek ini. Vercel menambahkan variabel <code>KV_REST_API_URL</code> dan <code>KV_REST_API_TOKEN</code> sendiri.</li>
          <li>Buka tab Deployments dan Redeploy, lalu muat ulang halaman ini.</li>
        </ol>
        <p className="note2" style={{ marginTop: 10 }}>Selama belum terhubung, tombol konfirmasi di undangan membuka WhatsApp ke nomor yang Anda isi.</p>
      </Grp>
    );

  return (
    <Grp title="Konfirmasi tamu" slide={7}>
      <div className="rsum">
        <div>
          <b>{items.length}</b>
          <span>Pengisi</span>
        </div>
        <div>
          <b>{orang}</b>
          <span>Orang hadir</span>
        </div>
        <div>
          <b>{tidak}</b>
          <span>Berhalangan</span>
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "14px 0" }}>
        <input className="rq" type="search" aria-label="Cari" placeholder="Cari nama atau ucapan" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="abtn dk" onClick={load} disabled={state === "load"}>
          {state === "load" ? "Memuat…" : "Muat ulang"}
        </button>
        <button type="button" className="abtn dk" onClick={exportCsv} disabled={!items.length}>
          Unduh CSV
        </button>
      </div>
      {state === "err" && <p style={{ color: "#9b2c1f" }}>{msg}</p>}
      {state === "ok" && items.length === 0 && <p className="note2">Belum ada konfirmasi masuk.</p>}
      <ul className="rlist">
        {shown.map((x) => (
          <li key={x.id}>
            <div className="rh">
              <b>{x.name}</b>
              <span className={"tag " + (x.attend === "Hadir" ? "y" : "n")}>{x.attend === "Hadir" ? `Hadir, ${x.count} orang` : "Berhalangan"}</span>
            </div>
            {x.message && <p className="rm">{x.message}</p>}
            <div className="rf">
              <small>
                {when(x.at)}
                {x.guest ? ` · undangan untuk ${x.guest}` : ""}
              </small>
              {sure === x.id ? (
                <span>
                  <button type="button" className="abtn dk" onClick={() => remove(x.id)}>
                    Ya, hapus
                  </button>{" "}
                  <button type="button" className="abtn dk" onClick={() => setSure("")}>
                    Batal
                  </button>
                </span>
              ) : (
                <button type="button" className="abtn dk" onClick={() => setSure(x.id)}>
                  Hapus
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Grp>
  );
}

type GuestRow = { code: string; name: string; at: number; seen: number; rsvp: { attend: string; count: number } | null };

/** Daftar tamu. Disimpan di server (Upstash); tiap tamu punya kode acak di link, jadi link tidak bisa ditebak. */
function GuestPanel({ base, setBase, shareMsg, setShareMsg, onAuthLost }: { base: string; setBase: (v: string) => void; shareMsg: string; setShareMsg: (v: string) => void; onAuthLost: () => void }) {
  const [items, setItems] = useState<GuestRow[]>([]);
  const [state, setState] = useState<"load" | "ok" | "off" | "err">("load");
  const [msg, setMsg] = useState("");
  const [names, setNames] = useState("");
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState("");
  const [q, setQ] = useState("");
  const [sure, setSure] = useState("");

  const load = async () => {
    setState("load");
    try {
      const r = await fetch("/api/admin/guests", { cache: "no-store" });
      if (r.status === 401) return onAuthLost();
      const j = (await r.json()) as { configured?: boolean; items?: GuestRow[]; error?: string };
      if (j.configured === false) return setState("off");
      if (!r.ok) {
        setMsg(j.error || "Gagal memuat.");
        return setState("err");
      }
      setItems(j.items || []);
      setState("ok");
    } catch {
      setMsg("Koneksi bermasalah.");
      setState("err");
    }
  };
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const add = async () => {
    const list = names.split("\n").map((x) => x.trim()).filter(Boolean);
    if (!list.length || busy) return;
    setBusy(true);
    setInfo("");
    try {
      const r = await fetch("/api/admin/guests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ names: list }) });
      if (r.status === 401) return onAuthLost();
      const j = (await r.json()) as { added?: number; skipped?: number; error?: string };
      if (!r.ok) setInfo(j.error || "Gagal menyimpan.");
      else {
        setInfo(`${j.added || 0} tamu ditambahkan${j.skipped ? `, ${j.skipped} dilewati karena namanya sudah ada` : ""}.`);
        setNames("");
        await load();
      }
    } catch {
      setInfo("Koneksi bermasalah.");
    }
    setBusy(false);
  };

  const remove = async (code: string) => {
    const r = await fetch(`/api/admin/guests?code=${encodeURIComponent(code)}`, { method: "DELETE" });
    if (r.status === 401) return onAuthLost();
    if (r.ok) setItems((a) => a.filter((x) => x.code !== code));
    setSure("");
  };

  const linkFor = (g: GuestRow) => `${base.replace(/\/$/, "")}/?to=${g.code}`;
  const msgFor = (g: GuestRow) => shareMsg.split("{nama}").join(g.name).split("{link}").join(linkFor(g));
  const f = q.trim().toLowerCase();
  const shown = f ? items.filter((x) => x.name.toLowerCase().includes(f)) : items;
  const opened = items.filter((x) => x.seen).length;
  const replied = items.filter((x) => x.rsvp).length;

  if (state === "off")
    return (
      <Grp title="Penyimpanan belum terhubung" sub="Daftar tamu disimpan di Upstash Redis supaya tidak hilang dan supaya hanya tamu terdaftar yang bisa membuka undangan.">
        <ol className="note2" style={{ paddingLeft: 18, display: "grid", gap: 6 }}>
          <li>Buka proyek di Vercel, tab Storage, lalu Create Database dan pilih Upstash for Redis (paket gratis cukup).</li>
          <li>Hubungkan ke proyek ini, lalu Redeploy dan muat ulang halaman ini.</li>
        </ol>
        <p className="note2" style={{ marginTop: 10 }}>Di komputer sendiri (npm run dev) tanpa penyimpanan, undangan terbuka untuk semua dan nama diambil dari ?to=Nama, hanya untuk mencoba.</p>
      </Grp>
    );

  return (
    <>
      <Grp title="Bagikan ke tamu" slide={0}>
        <ol className="steps">
          <li>Tulis nama tamu, satu per baris, lalu klik Tambah tamu. Daftarnya tersimpan di server.</li>
          <li>Setiap tamu mendapat link pribadi. Namanya tampil di sampul, dan konfirmasinya tercatat atas namanya. Tombol Salin pesan menyalin kalimat pengantar lengkap dengan nama dan link tamu itu, tinggal ditempel ke chat.</li>
          <li>Link tanpa kode, atau dengan kode yang tidak terdaftar, menampilkan Not Found. Menghapus tamu langsung mematikan linknya.</li>
        </ol>
      </Grp>
      <Grp title="Tambah tamu">
        <div className="fg">
          <F label="Alamat situs" type="url" wide value={base} onChange={setBase} hint="Terisi otomatis dari alamat halaman ini. Ganti bila memakai domain sendiri." />
          <F label="Nama tamu (satu per baris)" rows={5} wide value={names} onChange={setNames} />
          <F label="Pesan pengantar" rows={6} wide value={shareMsg} onChange={setShareMsg} hint="{nama} dan {link} diganti otomatis. Pesan ini ikut tersimpan lewat Terbitkan ke GitHub." />
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 12 }}>
          <button type="button" className="abtn dk" onClick={add} disabled={busy || !names.trim()}>
            {busy ? "Menyimpan…" : "Tambah tamu"}
          </button>
          {info && <span className="note2">{info}</span>}
        </div>
      </Grp>
      <Grp title="Daftar tamu" slide={0}>
        <div className="rsum">
          <div>
            <b>{items.length}</b>
            <span>Tamu</span>
          </div>
          <div>
            <b>{opened}</b>
            <span>Sudah membuka</span>
          </div>
          <div>
            <b>{replied}</b>
            <span>Sudah konfirmasi</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "14px 0" }}>
          <input className="rq" type="search" aria-label="Cari tamu" placeholder="Cari nama tamu" value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="button" className="abtn dk" onClick={load} disabled={state === "load"}>
            {state === "load" ? "Memuat…" : "Muat ulang"}
          </button>
        </div>
        {state === "err" && <p style={{ color: "#9b2c1f" }}>{msg}</p>}
        {state === "ok" && items.length === 0 && <p className="note2">Belum ada tamu. Tambahkan nama di atas.</p>}
        <div className="glist">
          {shown.map((g) => (
            <div className="gr" key={g.code}>
              <b>
                {g.name}
                <small className="gs">
                  {g.rsvp ? (g.rsvp.attend === "Hadir" ? `Konfirmasi: hadir, ${g.rsvp.count} orang` : "Konfirmasi: berhalangan") : g.seen ? "Sudah membuka" : "Belum membuka"}
                </small>
              </b>
              <input readOnly value={linkFor(g)} aria-label={`Link untuk ${g.name}`} />
              <CopyBtn text={msgFor(g)} label="Salin pesan" doneLabel="Tersalin" className="abtn dk pri" />
              <CopyBtn text={linkFor(g)} label="Salin link" doneLabel="Tersalin" className="abtn dk" />
              <a className="abtn dk" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(msgFor(g))}`}>
                WhatsApp
              </a>
              {sure === g.code ? (
                <span style={{ display: "inline-flex", gap: 6 }}>
                  <button type="button" className="abtn dk" onClick={() => remove(g.code)}>
                    Ya, hapus
                  </button>
                  <button type="button" className="abtn dk" onClick={() => setSure("")}>
                    Batal
                  </button>
                </span>
              ) : (
                <button type="button" className="abtn dk" onClick={() => setSure(g.code)}>
                  Hapus
                </button>
              )}
            </div>
          ))}
        </div>
      </Grp>
    </>
  );
}

export default function Admin({ initial, mode, onLogout }: { initial: Config; mode?: string; onLogout: () => void }) {
  const [draft, setDraft] = useState<Config>(initial);
  const [tab, setTab] = useState<Tab>("mempelai");
  const [slide, setSlide] = useState(3);
  const [dirty, setDirty] = useState(false);
  const [restored, setRestored] = useState(false);
  const [showPv, setShowPv] = useState(false);
  const [base, setBase] = useState("");
  const [gh, setGh] = useState<GH>({ owner: "", repo: "", branch: "main", token: "" });
  const [log, setLog] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const d = localStorage.getItem(DRAFT_KEY);
      if (d) {
        setDraft(JSON.parse(d) as Config);
        setDirty(true);
        setRestored(true);
      }
      const g = localStorage.getItem(GH_KEY);
      if (g) setGh(JSON.parse(g) as GH);
    } catch {
      /* abaikan */
    }
    setBase(window.location.origin);
    loaded.current = true;
  }, []);

  useEffect(() => {
    if (!loaded.current || !dirty) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      /* foto besar bisa melebihi kuota: abaikan */
    }
  }, [draft, dirty]);

  // Lagu yang baru dipilih dan belum diterbitkan, dikunci dengan path tujuannya (mis. /lagu-2.mp3).
  const [songFiles, setSongFiles] = useState<Record<string, { file: File; blob: string }>>({});
  const songs = draft.settings.songs ?? [];
  const onSongs = (list: FileList | null) => {
    if (!list || !list.length) return;
    let cur = [...songs];
    const add: Record<string, { file: File; blob: string }> = {};
    let used = Math.max(0, ...cur.map((x) => +(/\/lagu-(\d+)\./.exec(x.url)?.[1] ?? 0)));
    for (const f of Array.from(list)) {
      if (f.size > 25 * 1024 * 1024) {
        setErr(`${f.name} terlalu besar. Pakai maksimal 25 MB per lagu.`);
        continue;
      }
      const ext = (f.name.split(".").pop() || "mp3").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp3";
      used += 1;
      const url = `/lagu-${used}.${ext}`;
      add[url] = { file: f, blob: URL.createObjectURL(f) };
      cur = [...cur, { url, title: f.name.replace(/\.[^.]+$/, "").slice(0, 80) }];
    }
    setSongFiles((m) => ({ ...m, ...add }));
    setDraft((d) => ({ ...d, settings: { ...d.settings, music: true, songs: cur } }));
    setDirty(true);
    setErr("");
  };
  const setSongs = (next: typeof songs) => {
    setDraft((d) => ({ ...d, settings: { ...d.settings, songs: next } }));
    setDirty(true);
  };

  const set = (path: string, v: unknown) => {
    setDraft((d) => withp(d, path, v));
    setDirty(true);
  };
  const v = (path: string) => String(getp(draft, path) ?? "");

  const imgPath = (m: (typeof IMGS)[number], url: string) => `/${m.base}.${extOf(url)}`;
  const pending = IMGS.filter((m) => v(m.key).startsWith("data:"));
  const exportConfig = (): Config => {
    let c = draft;
    for (const m of pending) c = withp(c, m.key, imgPath(m, v(m.key)));
    return c;
  };
  const jsonText = () => JSON.stringify(exportConfig(), null, 2) + "\n";

  const onPhoto = async (m: (typeof IMGS)[number], f?: File) => {
    if (!f) return;
    try {
      set(m.key, await resizePhoto(f, m.kind));
      setSlide(m.slide);
      setErr("");
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const publish = async () => {
    if (busy) return;
    setBusy(true);
    setErr("");
    setLog("");
    try {
      if (!gh.owner || !gh.repo || !gh.token) throw new Error("Isi pemilik, nama repo, dan token GitHub dulu.");
      localStorage.setItem(GH_KEY, JSON.stringify(gh));
      for (const m of pending) {
        setLog((l) => l + `Mengunggah ${m.title.toLowerCase()}…\n`);
        await putFile(gh, "public" + imgPath(m, v(m.key)), v(m.key).split(",")[1], `Perbarui ${m.title.toLowerCase()} dari dashboard`);
      }
      for (const [url, { file }] of Object.entries(songFiles)) {
        if (!songs.some((x) => x.url === url)) continue;
        setLog((l) => l + `Mengunggah lagu ${url.slice(1)}…\n`);
        await putFile(gh, "public" + url, bufToB64(await file.arrayBuffer()), "Perbarui lagu undangan dari dashboard");
      }
      setLog((l) => l + "Menyimpan invitation.json…\n");
      await putFile(gh, "src/config/invitation.json", textToB64(jsonText()), "Perbarui isi undangan dari dashboard");
      setLog((l) => l + "Selesai. Vercel akan membangun ulang situs, biasanya kurang dari dua menit.");
      setDirty(false);
      localStorage.removeItem(DRAFT_KEY);
    } catch (e) {
      setErr((e as Error).message);
    }
    setBusy(false);
  };

  const TabBody = () => {
    switch (tab) {
      case "mempelai":
        return (
          <>
            {IMGS.filter((m) => m.key === "photo").map((m) => (
              <Grp key={m.key} title={m.title} slide={m.slide}>
                <ImgPick m={m} src={v(m.key)} onFile={(f) => onPhoto(m, f)} />
              </Grp>
            ))}
            {(["bride", "groom"] as const).map((k) => (
              <Grp key={k} title={k === "bride" ? "Mempelai wanita" : "Mempelai pria"} slide={3}>
                <div className="fg">
                  <F label="Nama lengkap" value={v(`${k}.name`)} onChange={(x) => set(`${k}.name`, x)} />
                  <F label="Nama panggilan (tampil di sampul)" value={v(`${k}.nick`)} onChange={(x) => set(`${k}.nick`, x)} />
                  <F label="Orang tua" rows={2} wide value={v(`${k}.parents`)} onChange={(x) => set(`${k}.parents`, x)} hint="Tekan Enter untuk baris baru." />
                </div>
                {IMGS.filter((m) => m.key === `${k}.photo`).map((m) => (
                  <ImgPick key={m.key} m={m} src={v(m.key)} onFile={(f) => onPhoto(m, f)} />
                ))}
              </Grp>
            ))}
          </>
        );
      case "acara":
        return (
          <>
            <Grp title="Waktu" slide={5}>
              <div className="fg">
                <F label="Tanggal & jam akad (WIB)" type="datetime-local" wide value={v("event.date")} onChange={(x) => set("event.date", x)} hint="Dipakai untuk hitung mundur, tanggal, dan tombol kalender." />
                <F label="Jam akad nikah" value={v("event.akadTime")} onChange={(x) => set("event.akadTime", x)} />
                <F label="Jam resepsi" value={v("event.resTime")} onChange={(x) => set("event.resTime", x)} />
              </div>
            </Grp>
            <Grp title="Lokasi" slide={5}>
              <div className="fg">
                <F label="Nama tempat" wide value={v("event.venue")} onChange={(x) => set("event.venue", x)} />
                <F label="Alamat" rows={3} wide value={v("event.address")} onChange={(x) => set("event.address", x)} />
                <F label="Link Google Maps" type="url" wide ph="https://maps.app.goo.gl/..." value={v("event.mapUrl")} onChange={(x) => set("event.mapUrl", x)} hint="Harus diawali https://. Kosongkan untuk menyembunyikan tombol lokasi." />
              </div>
            </Grp>
          </>
        );
      case "teks":
        return (
          <>
            <Grp title="Pembuka" slide={1}>
              <div className="fg">
                <F label="Salam" wide value={v("text.greet")} onChange={(x) => set("text.greet", x)} />
                <F label="Kalimat pembuka" rows={4} wide value={v("text.open")} onChange={(x) => set("text.open", x)} />
                <F label="Kalimat penutup pembuka" rows={3} wide value={v("text.closing")} onChange={(x) => set("text.closing", x)} />
              </div>
            </Grp>
            <Grp title="Ayat" slide={2}>
              <div className="fg">
                <F label="Teks Arab" rows={3} wide dir="rtl" value={v("text.arabic")} onChange={(x) => set("text.arabic", x)} />
                <F label="Terjemahan" rows={4} wide value={v("text.verse")} onChange={(x) => set("text.verse", x)} />
                <F label="Sumber" wide value={v("text.verseSrc")} onChange={(x) => set("text.verseSrc", x)} />
              </div>
            </Grp>
            <Grp title="Penutup" slide={9}>
              <div className="fg">
                <F label="Ucapan terima kasih" rows={4} wide value={v("text.thanks")} onChange={(x) => set("text.thanks", x)} />
              </div>
            </Grp>
          </>
        );
      case "cerita":
        return (
          <>
            {draft.story.map((_, i) => (
              <Grp key={i} title={`Momen ${i + 1}`} slide={6}>
                <div className="fg">
                  <F label="Penanda waktu" value={v(`story.${i}.year`)} onChange={(x) => set(`story.${i}.year`, x)} />
                  <F label="Judul" value={v(`story.${i}.title`)} onChange={(x) => set(`story.${i}.title`, x)} />
                  <F label="Kalimat singkat" value={v(`story.${i}.tx`)} onChange={(x) => set(`story.${i}.tx`, x)} />
                </div>
              </Grp>
            ))}
          </>
        );
      case "hadiah":
        return (
          <>
            <Grp title="Titipan hati" slide={8}>
              <div className="fg">
                <F label="Kalimat pengantar" rows={3} wide value={v("gift.note")} onChange={(x) => set("gift.note", x)} />
                <F label="Nama bank" value={v("gift.bank")} onChange={(x) => set("gift.bank", x)} />
                <F label="Nomor rekening" value={v("gift.no")} onChange={(x) => set("gift.no", x)} />
                <F label="Atas nama" wide value={v("gift.owner")} onChange={(x) => set("gift.owner", x)} />
              </div>
            </Grp>
            <Grp title="Konfirmasi lewat WhatsApp" slide={7} sub="Dipakai untuk tombol Kabari lewat WhatsApp, dan sebagai cadangan bila penyimpanan konfirmasi belum terhubung.">
              <div className="fg">
                <F label="Nomor WhatsApp" type="tel" wide ph="6281234567890" value={v("rsvp.wa")} onChange={(x) => set("rsvp.wa", x)} hint="Format internasional tanpa + dan spasi, awali dengan 62." />
              </div>
            </Grp>
            <Grp title="Musik latar">
              <label className="chk">
                <input type="checkbox" checked={draft.settings.music} onChange={(e) => set("settings.music", e.target.checked)} />
                <div>
                  <b>Musik latar</b>
                  <span>Mulai terdengar saat undangan dibuka. Boleh lebih dari satu lagu.</span>
                </div>
              </label>
              <div className="songs">
                {songs.length === 0 && <p className="note2">Belum ada lagu. Selama kosong, yang diputar adalah piano buatan browser.</p>}
                {songs.map((x, i) => (
                  <div className="song" key={x.url}>
                    <span className="no">{i + 1}</span>
                    <div className="sb">
                      <input aria-label={`Judul lagu ${i + 1}`} value={x.title} maxLength={80} onChange={(e) => setSongs(songs.map((y, j) => (j === i ? { ...y, title: e.target.value } : y)))} />
                      <audio controls preload="none" src={songFiles[x.url]?.blob || x.url} />
                      <small>{songFiles[x.url] ? `Baru, diunggah sebagai ${x.url} saat Terbitkan.` : x.url}</small>
                    </div>
                    <div className="sa">
                      <button type="button" className="abtn dk" disabled={i === 0} aria-label="Naikkan" onClick={() => { const n = [...songs]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; setSongs(n); }}>↑</button>
                      <button type="button" className="abtn dk" disabled={i === songs.length - 1} aria-label="Turunkan" onClick={() => { const n = [...songs]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; setSongs(n); }}>↓</button>
                      <button type="button" className="abtn dk" onClick={() => setSongs(songs.filter((_, j) => j !== i))}>Hapus</button>
                    </div>
                  </div>
                ))}
                <label className="abtn gold" style={{ cursor: "pointer", alignSelf: "flex-start" }}>
                  Tambah lagu
                  <input type="file" multiple hidden accept="audio/*,.mp3,.m4a,.ogg,.wav" onChange={(e) => { onSongs(e.target.files); e.target.value = ""; }} />
                </label>
                <p className="note2">
                  Maksimal 25 MB per lagu. Browser hanya mengizinkan suara setelah tamu menyentuh layar, jadi lagu mulai pada sentuhan pertama atau saat tombol Open Invitation ditekan. Lagu yang dihapus dari daftar tidak lagi diputar, tapi file-nya tetap ada di folder <code>public</code> sampai Anda hapus manual.
                </p>
                <div className="fg">
                  <F
                    label="Tempo lagu (BPM)"
                    type="number"
                    wide
                    ph="60"
                    value={v("settings.bpm")}
                    onChange={(x) => set("settings.bpm", x === "" ? undefined : Math.min(220, Math.max(30, Math.round(Number(x)) || 60)))}
                    hint="Dipakai agar auto scroll bergeser tepat pada ketukan lagu. Kosongkan bila tidak tahu, dianggap 60. Tidak berlaku untuk piano bawaan, yang sudah pas."
                  />
                </div>
              </div>
            </Grp>
          </>
        );
      case "konfirmasi":
        return <RsvpList onAuthLost={onLogout} />;
      case "tamu":
        return <GuestPanel base={base} setBase={setBase} shareMsg={draft.shareMsg} setShareMsg={(x) => set("shareMsg", x)} onAuthLost={onLogout} />;
      case "terbit":
        return (
          <>
            <Grp title="Terbitkan ke GitHub" sub="Menyimpan perubahan langsung ke repo. Vercel lalu membangun ulang situs secara otomatis.">
              <div className="fg">
                <F label="Pemilik repo" ph="username-github" value={gh.owner} onChange={(x) => setGh({ ...gh, owner: x.trim() })} />
                <F label="Nama repo" ph="undangan-elsa-angga" value={gh.repo} onChange={(x) => setGh({ ...gh, repo: x.trim() })} />
                <F label="Branch" value={gh.branch} onChange={(x) => setGh({ ...gh, branch: x.trim() })} />
                <F label="Token GitHub" type="password" value={gh.token} onChange={(x) => setGh({ ...gh, token: x.trim() })} hint="Fine-grained token, akses hanya ke repo ini, izin Contents: Read and write. Disimpan di browser ini saja." />
              </div>
              <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button type="button" className="abtn gold" onClick={publish} disabled={busy}>
                  {busy ? "Menerbitkan…" : "Terbitkan ke GitHub"}
                </button>
              </div>
              {(log || err) && <div className="log">{log}{err && <b style={{ color: "#9b2c1f" }}>{err}</b>}</div>}
            </Grp>
            <Grp title="Tanpa token: unduh lalu unggah manual" sub="Ganti file di repo, lalu commit. Vercel membangun ulang otomatis.">
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button type="button" className="abtn dk" onClick={() => downloadBlob("invitation.json", new Blob([jsonText()], { type: "application/json" }))}>
                  Unduh invitation.json
                </button>
                <CopyBtn text={jsonText()} label="Salin JSON" className="abtn dk" />
                {Object.entries(songFiles)
                  .filter(([u]) => songs.some((x) => x.url === u))
                  .map(([u, { file }]) => (
                    <button key={u} type="button" className="abtn dk" onClick={() => downloadBlob(u.slice(1), file)}>
                      Unduh {u.slice(1)}
                    </button>
                  ))}
                {pending.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    className="abtn dk"
                    onClick={async () => downloadBlob(imgPath(m, v(m.key)).slice(1), await (await fetch(v(m.key))).blob())}
                  >
                    Unduh {imgPath(m, v(m.key)).slice(1)}
                  </button>
                ))}
              </div>
              <p className="note2" style={{ marginTop: 12 }}>
                invitation.json menggantikan <code>src/config/invitation.json</code>. Setiap gambar yang diunduh menggantikan file bernama sama di folder <code>public</code>.
              </p>
            </Grp>
            <Grp title="Pulihkan atau mulai ulang">
              <label className="abtn dk" style={{ cursor: "pointer" }}>
                Impor invitation.json
                <input
                  type="file"
                  accept="application/json"
                  hidden
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      setDraft(JSON.parse(await f.text()) as Config);
                      setDirty(true);
                      setErr("");
                    } catch {
                      setErr("File JSON tidak valid.");
                    }
                  }}
                />
              </label>{" "}
              <button
                type="button"
                className="abtn dk"
                onClick={() => {
                  setDraft(initial);
                  setDirty(false);
                  localStorage.removeItem(DRAFT_KEY);
                  setRestored(false);
                }}
              >
                Buang draf
              </button>
            </Grp>
          </>
        );
    }
  };

  return (
    <div className={"adm" + (showPv ? " showpv" : "")}>
      <header className="abar">
        <div>
          <b>Dashboard</b>
          <span className="sub">Undangan {draft.bride.nick} &amp; {draft.groom.nick}</span>
        </div>
        <div className="ar-r">
          <span className={"chip" + (dirty ? " dirty" : "")}>{restored ? "Draf dipulihkan, belum diterbitkan" : dirty ? "Belum diterbitkan" : "Sesuai situs"}</span>
          <a className="abtn" href="/">
            Lihat undangan
          </a>
          {mode === "password" && (
            <button type="button" className="abtn" onClick={onLogout}>
              Keluar
            </button>
          )}
          <button type="button" className="abtn gold" onClick={() => setTab("terbit")}>
            Terbitkan
          </button>
        </div>
      </header>
      <div className="agrid">
        <section
          onFocusCapture={(e) => {
            const g = (e.target as HTMLElement).closest("[data-slide]");
            if (g) setSlide(+(g.getAttribute("data-slide") as string));
          }}
        >
          <div className="tabs" role="tablist">
            {TAB_LIST.map(([id, label, s]) => (
              <button
                key={id}
                type="button"
                role="tab"
                className="tab"
                aria-selected={tab === id}
                onClick={() => {
                  setTab(id);
                  setSlide(s);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {TabBody()}
        </section>
        <aside className="apv">
          <Invitation config={draft} preview index={slide} guest="Nama Tamu" />
        </aside>
      </div>
      <button type="button" className="pvt" onClick={() => setShowPv((s) => !s)}>
        {showPv ? "Tutup" : "Pratinjau"}
      </button>
    </div>
  );
}
