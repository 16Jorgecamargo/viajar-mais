"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { artAssets } from "./assets";

interface StampProps {
  animate?: boolean;
  className?: string;
  label?: string;
  delay?: number;
}

export function Stamp({ animate = true, className, label, delay = 0 }: StampProps) {
  const reduceMotion = useReducedMotion();
  const play = animate && !reduceMotion;
  return (
    <motion.img
      src={artAssets.stamp}
      alt={label ?? ""}
      aria-hidden={label ? undefined : true}
      draggable={false}
      className={cn("pointer-events-none aspect-[460/479] w-28 select-none drop-shadow-[0_6px_8px_rgb(48_30_8/0.35)]", className)}
      initial={play ? { opacity: 0, scale: 1.8, rotate: -18 } : { rotate: -6 }}
      animate={{ opacity: 1, scale: 1, rotate: -6 }}
      transition={play ? { delay, type: "spring", stiffness: 520, damping: 22, mass: 0.9 } : { duration: 0 }}
    />
  );
}

interface PostmarkProps {
  animate?: boolean;
  className?: string;
  children?: ReactNode;
  delay?: number;
}

export function Postmark({ animate = true, className, children, delay = 0.1 }: PostmarkProps) {
  const reduceMotion = useReducedMotion();
  const play = animate && !reduceMotion;
  return (
    <div className={cn("relative inline-grid place-items-center", className)}>
      <motion.img
        src={artAssets.postmark}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none aspect-[600/316] w-56 select-none mix-blend-multiply"
        initial={play ? { opacity: 0, scale: 1.6, rotate: -16 } : { rotate: -8, opacity: 0.92 }}
        animate={{ opacity: 0.92, scale: 1, rotate: -8 }}
        transition={play ? { delay, type: "spring", stiffness: 480, damping: 20 } : { duration: 0 }}
      />
      {children ? (
        <motion.div
          className="absolute inset-0 grid place-items-center"
          initial={play ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={{ delay: delay + 0.25, duration: 0.2 }}
        >
          {children}
        </motion.div>
      ) : null}
    </div>
  );
}
