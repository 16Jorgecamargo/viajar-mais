import type { Metadata } from "next";
import { RoleGate } from "@/components/partner/role-gate";
import { UnitsScreen } from "@/features/partner-listings/components/units-screen";

export const metadata: Metadata = { title: "Acomodações" };

export default async function AccommodationUnitsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <RoleGate role="lodging">
      <UnitsScreen accommodationId={id} />
    </RoleGate>
  );
}
