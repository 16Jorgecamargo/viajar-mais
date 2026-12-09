"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, type ReactNode } from "react";
import { pageTransition, pageVariants } from "@/lib/motion";

let firstPaintDone = false;

export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
  const reduceMotion = useReducedMotion();
  const animateEntry = firstPaintDone && !reduceMotion;

  useEffect(() => {
    firstPaintDone = true;
  }, []);

  return (
    <motion.div className={className} variants={pageVariants} initial={animateEntry ? "initial" : false} animate="enter" transition={pageTransition}>
      {children}
    </motion.div>
  );
}
