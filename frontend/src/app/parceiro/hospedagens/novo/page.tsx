import type { Metadata } from "next";
import { RoleGate } from "@/components/partner/role-gate";
import { AccommodationCreate } from "@/features/partner-listings/components/accommodation-create";

export const metadata: Metadata = { title: "Nova hospedagem" };

export default function NewAccommodationPage() {
  return (
    <RoleGate role="lodging">
      <AccommodationCreate />
    </RoleGate>
  );
}
