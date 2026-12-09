"use client";

import { useAnimationFrame, useReducedMotion } from "motion/react";
import { useRef } from "react";
import { cn } from "@/lib/cn";
import { artAssets } from "./assets";

interface GralhaFlightProps {
  className?: string;
  flapsPerSecond?: number;
  glide?: boolean;
  mirrored?: boolean;
  label?: string;
}

const wingOrigin = "64.45% 52.12%";
const bodyAxis = 20;

export function GralhaFlight({ className, flapsPerSecond = 2.4, glide = true, mirrored, label }: GralhaFlightProps) {
  const reduceMotion = useReducedMotion();
  const bodyRef = useRef<HTMLDivElement>(null);
  const upRef = useRef<HTMLImageElement>(null);
  const downRef = useRef<HTMLImageElement>(null);

  useAnimationFrame((time) => {
    if (reduceMotion) return;
    const seconds = time / 1000;
    const phase = seconds * Math.PI * 2 * flapsPerSecond;
    const lift = 0.36 + Math.sin(phase) * 0.62;
    const stroke = Math.cos(phase);
    const raised = lift >= 0;
    const span = Math.max(0.05, Math.min(1.04, Math.abs(lift) * (1 - Math.max(0, stroke) * 0.12)));
    const sweep = stroke * (raised ? 7 : -7);
    const depth = 1 + (1 - Math.min(1, Math.abs(lift))) * 0.07;
    const edge = Math.abs(lift) < 0.06;
    const transform = `rotate(${-bodyAxis}deg) scale(${depth.toFixed(3)}, ${span.toFixed(3)}) skewX(${sweep.toFixed(2)}deg) rotate(${bodyAxis}deg)`;
    if (upRef.current) {
      upRef.current.style.opacity = raised && !edge ? "1" : "0";
      if (raised) upRef.current.style.transform = transform;
    }
    if (downRef.current) {
      downRef.current.style.opacity = !raised && !edge ? "1" : "0";
      if (!raised) downRef.current.style.transform = transform;
    }
    if (bodyRef.current && glide) {
      const bob = Math.sin(seconds * 1.1) * 3 + Math.sin(phase - 0.5) * 2.4;
      bodyRef.current.style.transform = `translate3d(0, ${bob.toFixed(2)}px, 0)`;
    }
  });

  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("pointer-events-none relative aspect-[620/636] w-24 select-none", mirrored && "-scale-x-100", className)}
    >
      <div ref={bodyRef} className="absolute inset-0 drop-shadow-[-4px_10px_6px_rgb(20_14_2/0.3)]">
        <img ref={downRef} src={artAssets.birdWingDown} alt="" draggable={false} className="absolute inset-0 size-full opacity-0" style={{ transformOrigin: wingOrigin }} />
        <img src={artAssets.birdBody} alt="" draggable={false} className="absolute inset-0 size-full" />
        <img
          ref={upRef}
          src={artAssets.birdWingUp}
          alt=""
          draggable={false}
          className="absolute inset-0 size-full"
          style={{ transformOrigin: wingOrigin }}
        />
      </div>
    </div>
  );
}
