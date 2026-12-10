"use client";

import type { LoyaltyAccountView } from "@viajar/contracts";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { tierMeta, tierOrder, tierPerk, tierThreshold } from "./tier-meta";

export function TierProgress({ account, compact }: { account: LoyaltyAccountView; compact?: boolean }) {
  const reduceMotion = useReducedMotion();
  const currentIndex = tierOrder.indexOf(account.tier);
  const segmentShare = 100 / (tierOrder.length - 1);
  const filled = account.nextTier ? currentIndex * segmentShare + (account.progressPercent / 100) * segmentShare : 100;

  return (
    <div className="flex flex-col gap-3">
      <div className="relative px-6 sm:px-10">
        <div className="relative flex items-end justify-between">
          {tierOrder.map((tier, index) => {
            const reached = index <= currentIndex;
            const meta = tierMeta[tier];
            return (
              <div key={tier} className="relative z-10 flex w-0 flex-col items-center gap-1.5">
                <div className={cn("flex h-20 items-end justify-center sm:h-24", compact && "h-14 sm:h-16")}>
                  <img
                    src={meta.art}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className={cn(
                      "max-w-none select-none drop-shadow-[0_4px_6px_rgb(48_30_8/0.3)] transition-[filter,opacity]",
                      compact ? "w-10" : meta.artClass,
                      compact && tier === "araucaria" && "w-14",
                      !reached && "opacity-45 grayscale-[0.7]",
                    )}
                  />
                </div>
                <span
                  className={cn(
                    "size-4 rounded-full border-2",
                    reached ? "border-terracotta-700 bg-terracotta-600 shadow-[0_0_0_3px_var(--color-orange-100)]" : "border-cream-600 bg-cream-50",
                  )}
                  aria-hidden="true"
                />
              </div>
            );
          })}
        </div>
        <div className="absolute inset-x-6 bottom-[0.45rem] h-1.5 overflow-hidden rounded-pill bg-cream-400/70 sm:inset-x-10" aria-hidden="true">
          <motion.div
            className="h-full rounded-pill bg-[linear-gradient(90deg,var(--color-moss-600),var(--color-orange-500))]"
            initial={reduceMotion ? false : { width: 0 }}
            animate={{ width: `${filled}%` }}
            transition={{ duration: reduceMotion ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </div>
      <div className="flex justify-between gap-2">
        {tierOrder.map((tier, index) => (
          <div key={tier} className={cn("flex w-1/3 flex-col", index === 0 ? "items-start text-left" : index === tierOrder.length - 1 ? "items-end text-right" : "items-center text-center")}>
            <span className={cn("font-serif font-bold", tier === account.tier ? "text-terracotta-700" : "text-forest-900", compact ? "text-[0.95rem]" : "text-[1.05rem]")}>
              {tierMeta[tier].label}
            </span>
            <span className="text-[0.82rem] text-ink-muted">{formatNumber(tierThreshold(tier))} pts</span>
            {!compact && <span className="text-[0.78rem] text-ink-muted">{tierPerk(tier)}</span>}
          </div>
        ))}
      </div>
      <div
        role="progressbar"
        aria-label="Progresso até o próximo nível"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={account.nextTier ? account.progressPercent : 100}
        aria-valuetext={
          account.nextTier && account.pointsToNextTier !== null
            ? `Faltam ${account.pointsToNextTier} pontos para ${tierMeta[account.nextTier].label}`
            : "Nível máximo alcançado"
        }
        className="sr-only"
      />
    </div>
  );
}
