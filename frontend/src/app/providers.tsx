"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { z } from "zod";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { SessionProvider } from "@/features/auth/session-context";
import { NotificationsSync } from "@/features/notifications/components/notifications-sync";
import { QueryProvider } from "@/lib/query-client";

z.config(z.locales.ptBR());

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <QueryProvider>
        <TooltipProvider delayDuration={250}>
          <SessionProvider>
            <NotificationsSync />
            {children}
            <Toaster />
          </SessionProvider>
        </TooltipProvider>
      </QueryProvider>
    </MotionConfig>
  );
}
