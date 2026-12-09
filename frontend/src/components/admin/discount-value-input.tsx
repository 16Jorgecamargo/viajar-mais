import { forwardRef } from "react";
import { Input, type InputProps } from "@/components/ui/input";

interface DiscountValueInputProps extends Omit<InputProps, "leading" | "trailing"> {
  discountType: "percent" | "fixed";
}

export const DiscountValueInput = forwardRef<HTMLInputElement, DiscountValueInputProps>(function DiscountValueInput({ discountType, ...props }, ref) {
  return (
    <Input
      ref={ref}
      inputMode={discountType === "percent" ? "numeric" : "decimal"}
      placeholder={discountType === "percent" ? "10" : "50,00"}
      leading={discountType === "fixed" ? <span className="text-[0.95rem] font-semibold">R$</span> : undefined}
      trailing={discountType === "percent" ? <span className="pr-3 text-[0.95rem] font-semibold text-ink-muted">%</span> : undefined}
      {...props}
    />
  );
});
