"use client";

import { motion, useReducedMotion } from "motion/react";
import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

type Drift = "none" | "breeze" | "cloud" | "float";

interface SceneLayerProps {
  src: string;
  alt?: string;
  drift?: Drift;
  duration?: number;
  delay?: number;
  className?: string;
  style?: CSSProperties;
  priority?: boolean;
}

const driftFrames: Record<Exclude<Drift, "none">, { [key: string]: number[] }> = {
  breeze: { rotate: [0, 0.8, -0.4, 0] },
  cloud: { x: [0, 28, 0] },
  float: { y: [0, -4, 0] },
};

export function SceneLayer({ src, alt = "", drift = "none", duration, delay = 0, className, style, priority }: SceneLayerProps) {
  const reduceMotion = useReducedMotion();
  const animated = drift !== "none" && !reduceMotion;
  const frames = drift === "none" ? undefined : driftFrames[drift];
  const seconds = duration ?? (drift === "cloud" ? 60 : drift === "breeze" ? 9 : 7);
  return (
    <motion.img
      src={src}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      draggable={false}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={cn("pointer-events-none absolute select-none", drift === "breeze" && "origin-bottom", className)}
      style={style}
      animate={animated ? frames : undefined}
      transition={animated ? { duration: seconds, delay, ease: "easeInOut", repeat: Infinity } : undefined}
    />
  );
}
