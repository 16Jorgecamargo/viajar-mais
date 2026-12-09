"use client";

import type { FavoriteTarget } from "@viajar/contracts";
import { Heart } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { cn } from "@/lib/cn";
import { useIsFavorite, useToggleFavoriteMutation } from "@/features/favorites/hooks";
import { useSessionStore } from "@/stores/session";

interface FavoriteButtonProps {
  target: FavoriteTarget;
  id: string;
  name?: string;
  variant?: "floating" | "inline";
  className?: string;
}

export function FavoriteButton({ target, id, name, variant = "floating", className }: FavoriteButtonProps) {
  const status = useSessionStore((state) => state.status);
  const favorite = useIsFavorite(target, id);
  const toggle = useToggleFavoriteMutation();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const subject = name ? ` ${name}` : "";
  const label = favorite ? `Remover${subject} dos favoritos` : `Salvar${subject} nos favoritos`;

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (status !== "authenticated") {
      const next = `${window.location.pathname}${window.location.search}`;
      router.push(`/entrar?next=${encodeURIComponent(next)}`);
      return;
    }
    toggle.mutate({ target, id, favorite: !favorite });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={favorite}
      aria-label={label}
      title={label}
      disabled={status === "loading" || status === "idle"}
      className={cn(
        "group relative inline-flex shrink-0 items-center justify-center gap-2 rounded-pill transition-[background-color,box-shadow,transform] duration-150 active:scale-95 disabled:opacity-60",
        variant === "floating"
          ? "size-11 border border-cream-100/70 bg-cream-50/90 text-terracotta-700 shadow-[0_3px_8px_rgb(40_20_4/0.3)] backdrop-blur-[2px] hover:bg-cream-50"
          : "h-11 border border-cream-500 px-4 text-forest-900 paper-light shadow-[var(--shadow-bevel-paper),0_2px_4px_rgb(84_52_14/0.2)] hover:bg-cream-200",
        className,
      )}
    >
      <span className="relative grid size-5 place-items-center">
        <motion.span
          key={favorite ? "on" : "off"}
          initial={reduceMotion ? false : { scale: favorite ? 0.4 : 1.2 }}
          animate={{ scale: 1 }}
          transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 16 }}
          className="grid place-items-center"
        >
          <Heart
            aria-hidden="true"
            strokeWidth={2}
            className={cn("size-5 transition-colors", favorite ? "fill-terracotta-600 text-terracotta-700" : "fill-transparent text-terracotta-700 group-hover:fill-terracotta-100")}
          />
        </motion.span>
        <AnimatePresence>
          {favorite && !reduceMotion ? (
            <motion.span
              key="burst"
              aria-hidden="true"
              initial={{ opacity: 0.7, scale: 0.6 }}
              animate={{ opacity: 0, scale: 2.1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="pointer-events-none absolute inset-0 rounded-full border-2 border-terracotta-600"
            />
          ) : null}
        </AnimatePresence>
      </span>
      {variant === "inline" ? <span className="text-base font-medium">{favorite ? "Salvo" : "Salvar"}</span> : null}
    </button>
  );
}
