import Gate from "@/components/Gate";

export const metadata = { title: "Not Found" };

export default function NotFound() {
  return <Gate code="404" title="Not Found" text="This invitation link is not valid. Please open the personal link we sent you." />;
}
