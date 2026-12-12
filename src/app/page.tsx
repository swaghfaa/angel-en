import ClientOnly from "@/components/ClientOnly";
import Home from "@/components/Home";
import { config } from "@/lib/config";

export default function Page() {
  return (
    <ClientOnly>
      <Home config={config} />
    </ClientOnly>
  );
}
