"use client";

import { Panel } from "@/components/ui/panel";
import { ChangePasswordForm } from "./change-password-form";
import { MarketingSettings } from "./marketing-settings";
import { DeleteAccountAction, ExportDataAction } from "./privacy-settings";
import { PushSettings } from "./push-settings";

export function SettingsScreen() {
  return (
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <Panel id="senha" title="Senha" description="Troque a senha sempre que desconfiar de algum acesso." className="xl:col-span-2">
        <ChangePasswordForm />
      </Panel>
      <Panel id="notificacoes-navegador" title="Avisos no navegador" description="Escolha como quer saber das novidades.">
        <PushSettings />
      </Panel>
      <Panel id="comunicacoes" title="Comunicações" description="Você decide o que chega na sua caixa de entrada.">
        <MarketingSettings />
      </Panel>
      <Panel id="privacidade" title="Privacidade e dados" description="Direitos garantidos pela LGPD." tone="danger" className="xl:col-span-2">
        <div className="flex flex-col gap-5">
          <ExportDataAction />
          <div className="border-t border-dashed border-cream-500" />
          <DeleteAccountAction />
        </div>
      </Panel>
    </div>
  );
}
