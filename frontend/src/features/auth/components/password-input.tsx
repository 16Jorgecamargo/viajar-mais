"use client";

import { Eye, EyeOff } from "lucide-react";
import { forwardRef, useState } from "react";
import { Input, type InputProps } from "@/components/ui/input";

export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, "type" | "trailing">>(function PasswordInput(props, ref) {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      ref={ref}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
          aria-pressed={visible}
          className="inline-flex size-10 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-forest-900/8 hover:text-forest-900"
        >
          {visible ? <EyeOff aria-hidden="true" className="size-[1.15rem]" /> : <Eye aria-hidden="true" className="size-[1.15rem]" />}
        </button>
      }
      {...props}
    />
  );
});
