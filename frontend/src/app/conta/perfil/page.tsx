import type { Metadata } from "next";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { ProfileScreen } from "@/features/users/components/profile-screen";

export const metadata: Metadata = { title: "Perfil" };

export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="account"
        title="Seu perfil"
        description="Dados pessoais, foto e interesses. Quanto mais completo, melhores as sugestões de hospedagens e passeios."
      />
      <ProfileScreen />
    </div>
  );
}
