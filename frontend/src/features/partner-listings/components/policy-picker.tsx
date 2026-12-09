"use client";

import type { CancellationPolicy } from "@viajar/contracts";
import { RadioChoice, RadioGroup } from "@/components/ui/radio-group";
import { cancellationPolicyMeta, cancellationPolicyOrder } from "../listing-meta";

interface PolicyPickerProps {
  value: CancellationPolicy;
  onChange: (value: CancellationPolicy) => void;
  labelledBy: string;
}

export function PolicyPicker({ value, onChange, labelledBy }: PolicyPickerProps) {
  return (
    <div className="flex flex-col gap-3">
      <RadioGroup value={value} onValueChange={(next) => onChange(next as CancellationPolicy)} aria-labelledby={labelledBy} className="sm:grid-cols-3">
        {cancellationPolicyOrder.map((policy) => (
          <RadioChoice key={policy} value={policy} label={cancellationPolicyMeta[policy].label} description={cancellationPolicyMeta[policy].summary} />
        ))}
      </RadioGroup>
      <p className="rounded-field border border-dashed border-moss-600/40 bg-moss-100/60 px-4 py-3 text-[0.97rem] text-moss-800" aria-live="polite">
        <strong className="font-semibold">Na prática:</strong> {cancellationPolicyMeta[value].detail} Se você cancelar uma reserva, o hóspede sempre recebe o valor integral.
      </p>
    </div>
  );
}
