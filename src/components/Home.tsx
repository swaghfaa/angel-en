"use client";

import { useEffect, useState } from "react";
import type { Config } from "@/lib/types";
import Invitation from "./Invitation";

/** Nama tamu diambil dari link, mis. /?to=Budi%20Santoso */
export default function Home({ config }: { config: Config }) {
  const [guest, setGuest] = useState<string | undefined>();
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("to");
    if (q) setGuest(q.trim().slice(0, 60));
  }, []);
  return <Invitation config={config} guest={guest} />;
}
