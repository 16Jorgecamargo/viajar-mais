import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./spinner";

export const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-sans font-medium transition-[transform,box-shadow,background-color,color] duration-150 ease-out disabled:pointer-events-none disabled:opacity-55 aria-disabled:pointer-events-none aria-disabled:opacity-55 [&_svg]:size-[1.15em] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "relief-clay rounded-pill text-white shadow-[var(--shadow-bevel-clay),0_4px_8px_rgb(96_40_6/0.38)] [text-shadow:0_1px_2px_rgb(90_24_0/0.5)] hover:bg-terracotta-700 active:translate-y-0.5 active:shadow-[var(--shadow-bevel-clay),0_1px_2px_rgb(96_40_6/0.5)]",
        secondary:
          "relief-moss rounded-pill text-white shadow-[var(--shadow-bevel-moss),0_4px_8px_rgb(30_50_6/0.32)] [text-shadow:0_1px_2px_rgb(20_40_0/0.45)] hover:bg-moss-700 active:translate-y-0.5 active:shadow-[var(--shadow-bevel-moss),0_1px_2px_rgb(30_50_6/0.45)]",
        paper:
          "paper-light rounded-pill border border-cream-500 text-forest-900 shadow-[var(--shadow-bevel-paper),0_2px_4px_rgb(84_52_14/0.2)] hover:bg-cream-200 active:translate-y-0.5",
        ghost: "rounded-pill text-forest-900 hover:bg-forest-900/8 active:bg-forest-900/12",
        link: "rounded-xs px-0 text-petrol-700 underline decoration-petrol-700/40 decoration-2 underline-offset-4 hover:decoration-petrol-700",
        destructive:
          "rounded-pill bg-danger-600 text-white shadow-[inset_0_2px_1px_rgb(255_200_190/0.35),inset_0_-4px_4px_rgb(80_10_5/0.4),0_4px_8px_rgb(90_20_10/0.3)] hover:bg-danger-700 active:translate-y-0.5",
        onDark:
          "rounded-pill border border-cream-200/40 text-cream-200 hover:bg-cream-200/10 active:bg-cream-200/15",
      },
      size: {
        sm: "h-9 px-4 text-[0.95rem]",
        md: "h-11 px-6 text-base",
        lg: "h-13 px-8 text-[1.1rem]",
      },
      block: { true: "w-full" },
    },
    compoundVariants: [{ variant: "link", className: "h-auto px-0" }],
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  loadingText?: string;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, block, asChild = false, loading = false, loadingText, disabled, children, type, ...props },
  ref,
) {
  if (asChild) {
    return (
      <Slot.Root ref={ref} className={cn(buttonVariants({ variant, size, block }), className)} {...props}>
        {children}
      </Slot.Root>
    );
  }
  return (
    <button
      ref={ref}
      type={type ?? "button"}
      className={cn(buttonVariants({ variant, size, block }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner /> : null}
      {loading && loadingText ? loadingText : children}
    </button>
  );
});
