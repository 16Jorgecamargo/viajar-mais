import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const surfaceVariants = cva("relative", {
  variants: {
    tone: {
      paper: "paper text-ink",
      light: "paper-light text-ink",
      forest: "relief-forest text-ink-on-dark",
      deep: "relief-deep text-ink-on-dark",
      moss: "relief-moss text-white",
      petrol: "relief-petrol text-white",
    },
    elevation: {
      flat: "",
      raised: "shadow-[var(--shadow-paper)]",
      floating: "shadow-[var(--shadow-float)]",
    },
    radius: {
      none: "",
      card: "rounded-card",
      sheet: "rounded-sheet",
    },
    bevel: { true: "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[var(--shadow-bevel-paper)]" },
  },
  defaultVariants: { tone: "paper", elevation: "flat", radius: "none" },
});

export interface PaperSurfaceProps extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof surfaceVariants> {}

export const PaperSurface = forwardRef<HTMLDivElement, PaperSurfaceProps>(function PaperSurface(
  { className, tone, elevation, radius, bevel, ...props },
  ref,
) {
  const dark = tone === "forest" || tone === "deep" || tone === "moss" || tone === "petrol";
  return <div ref={ref} data-surface={dark ? "dark" : undefined} className={cn(surfaceVariants({ tone, elevation, radius, bevel }), className)} {...props} />;
});
