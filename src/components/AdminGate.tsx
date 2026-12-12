"use client";

import { useCallback, useEffect, useState } from "react";
import Admin from "./Admin";
import type { Config } from "@/lib/types";

type St = "load" | "in" | "out" | "disabled";

/**
 * Masuk dicek di server: kata sandi ada di variabel ADMIN_PASSWORD (Vercel), dan hasil login berupa cookie
 * HttpOnly. Data konfirmasi tamu hanya bisa diambil dengan cookie itu.
 */
export default function AdminGate({ config }: { config: Config }) {
  const [st, setSt] = useState<St>("load");
  const [mode, setMode] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const check = useCallback(async () => {
    try {
      const j = (await (await fetch("/api/admin/session", { cache: "no-store" })).json()) as { mode: string; ok: boolean };
      setMode(j.mode);
      setSt(j.mode === "disabled" ? "disabled" : j.ok ? "in" : "out");
    } catch {
      setErr("Tidak bisa menghubungi server.");
      setSt("out");
    }
  }, []);
  useEffect(() => {
    void check();
  }, [check]);

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => undefined);
    setPw("");
    setSt("out");
  };

  if (st === "in") return <Admin initial={config} mode={mode} onLogout={logout} />;
  if (st === "load") return <div className="gate" aria-busy="true" />;
  if (st === "disabled")
    return (
      <div className="gate">
        <div className="gbox">
          <h1>Dashboard terkunci</h1>
          <p className="note2">
            Kata sandi belum diatur di server. Di Vercel buka Settings, Environment Variables, tambahkan <code>ADMIN_PASSWORD</code> dengan kata sandi pilihanmu, lalu Redeploy.
          </p>
        </div>
      </div>
    );
  return (
    <div className="gate">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || !pw) return;
          setBusy(true);
          setErr("");
          try {
            const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
            if (r.ok) {
              setPw("");
              await check();
            } else setErr(((await r.json().catch(() => ({}))) as { error?: string }).error || "Gagal masuk.");
          } catch {
            setErr("Tidak bisa menghubungi server.");
          }
          setBusy(false);
        }}
      >
        <h1>Dashboard</h1>
        <div className="fld">
          <label htmlFor="pw">Kata sandi</label>
          <input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" autoFocus />
          {err && <small style={{ color: "#9b2c1f" }}>{err}</small>}
        </div>
        <button type="submit" className="abtn gold" style={{ marginTop: 14 }} disabled={busy}>
          {busy ? "Memeriksa…" : "Masuk"}
        </button>
      </form>
    </div>
  );
}
