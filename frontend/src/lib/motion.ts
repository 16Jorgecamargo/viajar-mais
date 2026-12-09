import type { Transition, Variants } from "motion/react";

export const paperEase = [0.22, 1, 0.36, 1] as const;

export const pageTransition: Transition = { duration: 0.28, ease: paperEase };

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 10 },
  enter: { opacity: 1, y: 0 },
};

export const revealVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.42, ease: paperEase } },
};

export const staggerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
};

export const popoverMotion = {
  initial: { opacity: 0, y: -6, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -4, scale: 0.98 },
  transition: { duration: 0.18, ease: paperEase },
} as const;

export const layoutSpring: Transition = { type: "spring", stiffness: 420, damping: 38, mass: 0.8 };
