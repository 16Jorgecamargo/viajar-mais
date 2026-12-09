import type { Metadata } from "next";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { PartnerProfileScreen } from "@/features/partner-profile/components/profile-screen";

export const metadata: Metadata = { title: "Perfil comercial" };

export default function PartnerProfilePage() {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="partner"
        title="Perfil comercial"
        description="Como o seu negócio aparece para os viajantes nos anúncios e nos comprovantes."
      />
      <PartnerProfileScreen />
    </div>
  );
}
