import ClientOnly from "@/components/ClientOnly";
import AdminGate from "@/components/AdminGate";
import { config } from "@/lib/config";

export default function AdminPage() {
  return (
    <>
      <meta name="robots" content="noindex, nofollow" />
      <ClientOnly>
        <AdminGate config={config} />
      </ClientOnly>
    </>
  );
}
