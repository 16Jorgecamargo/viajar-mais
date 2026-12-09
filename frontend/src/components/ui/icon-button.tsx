import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./spinner";

const iconButtonVariants = cva(
  "inline-flex shrink-0 items-center justify-center rounded-full transition-[transform,background-color,color,box-shadow] duration-150 disabled:pointer-events-none disabled:opacity-50 active:translate-y-px [&_svg]:size-[1.2em]",
  {
    variants: {
      variant: {
        paper: "paper-light border border-cream-500 text-forest-900 shadow-[var(--shadow-bevel-paper),0_2px_4px_rgb(84_52_14/0.2)] hover:bg-cream-200",
        ghost: "text-forest-900 hover:bg-forest-900/8",
        primary: "relief-clay text-white shadow-[var(--shadow-bevel-clay),0_3px_6px_rgb(96_40_6/0.35)] hover:bg-terracotta-700",
        onDark: "text-cream-200 hover:bg-cream-200/12",
      },
      size: { sm: "size-9 text-base", md: "size-11 text-lg", lg: "size-13 text-xl" },
    },
    defaultVariants: { variant: "ghost", size: "md" },
  },
);

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof iconButtonVariants> {
  label: string;
  loading?: boolean;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, variant, size, className, loading, disabled, children, type, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? "button"}
      aria-label={label}
      title={label}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(iconButtonVariants({ variant, size }), className)}
      {...props}
    >
      {loading ? <Spinner /> : children}
    </button>
  );
});
