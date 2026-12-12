"use client";

import { useEffect } from "react";
import type { Config } from "@/lib/types";
import Invitation from "./Invitation";

/** Nama dan kode tamu sudah diperiksa server (lihat app/page.tsx). Di sini hanya mencatat bahwa undangan dibuka. */
export default function Home({ config, guest, code }: { config: Config; guest?: string; code?: string }) {
  useEffect(() => {
    if (!code) return;
    try {
      const k = "inv-seen-" + code;
      if (sessionStorage.getItem(k)) return;
      sessionStorage.setItem(k, "1");
    } catch {
      /* tanpa sessionStorage: tetap kirim */
    }
    void fetch("/api/guest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }), keepalive: true }).catch(() => {});
  }, [code]);
  return <Invitation config={config} guest={guest} code={code} />;
}
