"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { z } from "zod";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { useSessionSync } from "@/features/auth/hooks";
import { NotificationsSync } from "@/features/notifications/components/notifications-sync";
import { QueryProvider } from "@/lib/query-client";

z.config(z.locales.ptBR());

function SessionSync() {
  useSessionSync();
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <QueryProvider>
        <TooltipProvider delayDuration={250}>
          <SessionSync />
          <NotificationsSync />
          {children}
          <Toaster />
        </TooltipProvider>
      </QueryProvider>
    </MotionConfig>
  );
}
