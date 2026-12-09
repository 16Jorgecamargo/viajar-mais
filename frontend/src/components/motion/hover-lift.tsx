"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

export function HoverLift({ children, className, distance = 3 }: { children: ReactNode; className?: string; distance?: number }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      whileHover={reduceMotion ? undefined : { y: -distance }}
      whileFocus={reduceMotion ? undefined : { y: -distance }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
