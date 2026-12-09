"use client";

import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";
import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import { PaperWave } from "@/components/art/paper-wave";
import { cn } from "@/lib/cn";

interface CardProps extends HTMLMotionProps<"div"> {
  interactive?: boolean;
  tone?: "paper" | "plain";
}

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card({ className, interactive, tone = "paper", ...props }, ref) {
  const reduceMotion = useReducedMotion();
  const lift = interactive && !reduceMotion;
  return (
    <motion.div
      ref={ref}
      whileHover={lift ? { y: -3, boxShadow: "var(--shadow-lift)" } : undefined}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "relative flex flex-col overflow-hidden rounded-card border border-cream-500/80 text-ink shadow-[var(--shadow-paper)]",
        tone === "paper" ? "paper-light" : "bg-cream-50",
        interactive && "focus-within:shadow-[var(--shadow-lift)]",
        className,
      )}
      {...props}
    />
  );
});

interface CardMediaProps {
  src: string;
  alt: string;
  aspect?: string;
  children?: ReactNode;
  className?: string;
}

export function CardMedia({ src, alt, aspect = "aspect-[4/3]", children, className }: CardMediaProps) {
  return (
    <div className={cn("relative overflow-hidden bg-cream-300", aspect, className)}>
      <img src={src} alt={alt} loading="lazy" decoding="async" className="size-full object-cover" />
      {children}
      <PaperWave tone="paper" crest="20px" shadow={false} className="absolute inset-x-0 -bottom-px" />
    </div>
  );
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1 px-5 pt-5", className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("font-serif text-xl font-bold leading-snug text-forest-900", className)} {...props} />;
}

export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-[0.98rem] text-ink-muted", className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-5 py-4", className)} {...props} />;
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mt-auto flex items-center gap-3 border-t border-dashed border-cream-500 px-5 py-4", className)} {...props} />;
}
