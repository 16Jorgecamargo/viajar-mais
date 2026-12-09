"use client";

import { Switch } from "@/components/ui/switch";

interface ActiveSwitchProps {
  checked: boolean;
  label: string;
  pending?: boolean;
  onChange: (checked: boolean) => void;
}

export function ActiveSwitch({ checked, label, pending, onChange }: ActiveSwitchProps) {
  return (
    <label className="inline-flex items-center gap-2">
      <Switch checked={checked} onCheckedChange={onChange} disabled={pending} aria-label={label} />
      <span className="text-[0.92rem] font-medium text-ink-soft">{checked ? "Ativo" : "Inativo"}</span>
    </label>
  );
}
