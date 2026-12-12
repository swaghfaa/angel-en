"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Tampilkan isi hanya di browser. Ekstensi browser (antivirus, pemilih warna, dan sejenisnya)
 * sering menyisipkan atribut ke HTML sebelum React siap, dan itu memicu galat hydration.
 * Dengan cara ini tidak ada HTML dari server yang perlu dicocokkan.
 */
export default function ClientOnly({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(true), []);
  return <div suppressHydrationWarning>{on ? children : null}</div>;
}
