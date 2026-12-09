"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { revealVariants, staggerVariants } from "@/lib/motion";

interface RevealProps {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "ul" | "li" | "article";
}

export function Reveal({ children, className, as = "div" }: RevealProps) {
  const Component = motion[as];
  return (
    <Component
      className={className}
      variants={revealVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
    >
      {children}
    </Component>
  );
}

export function RevealGroup({ children, className, as = "div" }: RevealProps) {
  const Component = motion[as];
  return (
    <Component
      className={className}
      variants={staggerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
    >
      {children}
    </Component>
  );
}

export function RevealItem({ children, className, as = "div" }: RevealProps) {
  const Component = motion[as];
  return (
    <Component className={className} variants={revealVariants}>
      {children}
    </Component>
  );
}
