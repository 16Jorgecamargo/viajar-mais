"use client";

import { BellOff, BellRing, MonitorSmartphone } from "lucide-react";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  currentPushPermission,
  requestPushPermission,
  serverPushPermission,
  showNativeNotification,
  subscribeToPermission,
  type PushPermission,
} from "@/features/notifications/push";
import { useNotificationsStore } from "@/stores/notifications";

const permissionMeta: Record<PushPermission, { label: string; tone: "success" | "warning" | "danger" | "neutral" }> = {
  granted: { label: "Permitido no navegador", tone: "success" },
  default: { label: "Ainda não permitido", tone: "warning" },
  denied: { label: "Bloqueado no navegador", tone: "danger" },
  unsupported: { label: "Indisponível neste navegador", tone: "neutral" },
};

export function PushSettings() {
  const switchId = useId();
  const descriptionId = useId();
  const permission = useSyncExternalStore(subscribeToPermission, currentPushPermission, serverPushPermission);
  const pushEnabled = useNotificationsStore((state) => state.pushEnabled);
  const hydrated = useNotificationsStore((state) => state.pushHydrated);
  const hydratePush = useNotificationsStore((state) => state.hydratePush);
  const setPushEnabled = useNotificationsStore((state) => state.setPushEnabled);
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    if (!hydrated) hydratePush();
  }, [hydrated, hydratePush]);

  const askPermission = async () => {
    setRequesting(true);
    try {
      const result = await requestPushPermission();
      if (result === "granted") {
        setPushEnabled(true);
        toast.success("Pronto! Avisos do sistema liberados.");
      } else if (result === "denied") {
        toast.error("O navegador bloqueou os avisos. Libere nas configurações do site para receber.");
      }
    } finally {
      setRequesting(false);
    }
  };

  const toggle = (checked: boolean) => {
    setPushEnabled(checked);
    toast.success(checked ? "Avisos em tempo real ativados." : "Avisos em tempo real desativados.");
  };

  const sendTest = () =>
    showNativeNotification({ id: `test-${Date.now()}`, title: "Viajar+", message: "Os avisos estão funcionando. Boa viagem!" }, () => undefined);

  const meta = permissionMeta[permission];
  const unsupported = permission === "unsupported";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4 rounded-field border border-cream-500 bg-cream-50 px-4 py-4">
        <span className="relief-moss mt-0.5 grid size-11 max-sm:hidden shrink-0 place-items-center rounded-[0.85rem_0.85rem_0.85rem_0.3rem] text-white">
          {pushEnabled ? <BellRing aria-hidden="true" className="size-5" /> : <BellOff aria-hidden="true" className="size-5" />}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <label htmlFor={switchId} className="text-[1.04rem] font-semibold text-forest-900">
            Avisos em tempo real
          </label>
          <p id={descriptionId} className="text-[0.96rem] text-ink-soft">
            Confirmações, pagamentos e respostas chegam na hora enquanto o Viajar+ estiver aberto em alguma aba.
          </p>
        </div>
        <Switch
          id={switchId}
          aria-describedby={descriptionId}
          checked={hydrated && pushEnabled}
          disabled={!hydrated || unsupported}
          onCheckedChange={toggle}
          className="mt-1"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <MonitorSmartphone aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
          <span className="whitespace-nowrap text-[0.98rem] text-ink-soft">Avisos do sistema</span>
          <Badge tone={meta.tone}>{meta.label}</Badge>
        </div>
        {permission === "default" ? (
          <Button variant="paper" size="sm" onClick={() => void askPermission()} loading={requesting} loadingText="Aguardando…">
            Permitir avisos do sistema
          </Button>
        ) : null}
        {permission === "granted" ? (
          <Button variant="ghost" size="sm" onClick={sendTest}>
            Enviar aviso de teste
          </Button>
        ) : null}
      </div>
      {permission === "denied" ? (
        <p className="text-[0.95rem] text-ink-muted">
          Para liberar, clique no cadeado ao lado do endereço do site, procure por Notificações e escolha Permitir.
        </p>
      ) : null}
    </div>
  );
}
