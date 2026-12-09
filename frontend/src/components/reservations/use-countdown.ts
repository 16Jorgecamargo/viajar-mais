"use client";

import { useEffect, useState } from "react";

export function useCountdown(target: string | null): { remainingMs: number; label: string; expired: boolean } {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!target) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [target]);
  const remainingMs = target ? Math.max(0, Date.parse(target) - now) : 0;
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return { remainingMs, label: `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`, expired: Boolean(target) && remainingMs <= 0 };
}
