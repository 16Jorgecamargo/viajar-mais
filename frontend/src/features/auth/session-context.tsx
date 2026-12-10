"use client";

import type { RoleCode, SessionUser } from "@viajar/contracts";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useSessionStore, type SessionStatus } from "@/stores/session";
import { useSessionSync } from "./hooks";

interface SessionContextValue {
  user: SessionUser | null;
  status: SessionStatus;
  isAuthenticated: boolean;
  hasRole: (role: RoleCode) => boolean;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  useSessionSync();
  const user = useSessionStore((state) => state.user);
  const status = useSessionStore((state) => state.status);
  const value = useMemo<SessionContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: status === "authenticated",
      hasRole: (role) => Boolean(user?.roles.includes(role)),
    }),
    [user, status],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useSession precisa estar dentro de <SessionProvider>.");
  return context;
}
