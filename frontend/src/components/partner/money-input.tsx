"use client";

import { forwardRef, useEffect, useState, type InputHTMLAttributes } from "react";
import { Input } from "@/components/ui/input";

interface MoneyInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> {
  value: number | null | undefined;
  onChange: (cents: number | null) => void;
}

function centsToText(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || Number.isNaN(cents)) return "";
  return (cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function textToCents(text: string): number | null {
  const digits = text.replace(/\D/g, "");
  if (!digits) return null;
  return Number(digits);
}

export const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(function MoneyInput({ value, onChange, ...props }, ref) {
  const [text, setText] = useState(() => centsToText(value));
  useEffect(() => {
    setText((current) => (textToCents(current) === (value ?? null) ? current : centsToText(value)));
  }, [value]);
  return (
    <Input
      ref={ref}
      {...props}
      inputMode="numeric"
      autoComplete="off"
      value={text}
      leading={<span className="text-[0.95rem] font-semibold">R$</span>}
      onChange={(event) => {
        const cents = textToCents(event.target.value);
        setText(centsToText(cents));
        onChange(cents);
      }}
    />
  );
});
