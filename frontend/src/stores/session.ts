import { create } from "zustand";
import type { SessionUser } from "@viajar/contracts";

export type SessionStatus = "idle" | "loading" | "authenticated" | "anonymous";

interface SessionState {
  user: SessionUser | null;
  status: SessionStatus;
  setUser: (user: SessionUser | null) => void;
  setStatus: (status: SessionStatus) => void;
  clear: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  user: null,
  status: "idle",
  setUser: (user) => set({ user, status: user ? "authenticated" : "anonymous" }),
  setStatus: (status) => set({ status }),
  clear: () => set({ user: null, status: "anonymous" }),
}));
