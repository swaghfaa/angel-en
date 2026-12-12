import ClientOnly from "@/components/ClientOnly";
import Home from "@/components/Home";
import Gate from "@/components/Gate";
import { notFound } from "next/navigation";
import { config } from "@/lib/config";
import { CODE_RE } from "@/lib/clean";
import { getGuest, storeReady } from "@/lib/store";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ to?: string | string[] }> };

/**
 * Undangan hanya dikirim ke browser bila link membawa kode tamu yang terdaftar.
 * Tanpa kode, atau kode tidak dikenal: halaman 404. Isi undangan tidak ikut dikirim.
 */
export default async function Page({ searchParams }: Props) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.to) ? sp.to[0] : sp.to;
  const to = (raw || "").trim();

  if (!storeReady()) {
    // Mode dev tanpa penyimpanan: tetap bisa dicoba, nama diambil dari ?to=.
    if (process.env.NODE_ENV !== "production")
      return (
        <ClientOnly>
          <Home config={config} guest={to.slice(0, 60) || undefined} />
        </ClientOnly>
      );
    return <Gate title="Not available yet" text="This invitation is being set up. Please check back soon." />;
  }

  const code = to.toLowerCase();
  if (!CODE_RE.test(code)) notFound();
  let guest;
  try {
    guest = await getGuest(code);
  } catch {
    return <Gate title="Please try again" text="We could not open the invitation just now. Reload this page in a moment." />;
  }
  if (!guest) notFound();

  return (
    <ClientOnly>
      <Home config={config} guest={guest.name} code={code} />
    </ClientOnly>
  );
}
