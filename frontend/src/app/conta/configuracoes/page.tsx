import type { Metadata } from "next";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { SettingsScreen } from "@/features/users/components/settings-screen";

export const metadata: Metadata = { title: "Configurações" };

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="account"
        title="Configurações"
        description="Senha, avisos no navegador, comunicações e os seus direitos sobre os dados pessoais."
        showBird={false}
      />
      <SettingsScreen />
    </div>
  );
}
