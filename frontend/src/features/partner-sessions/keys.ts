import type { SessionStatus } from "@viajar/contracts";

export interface SessionRangeParams {
  from: string;
  to: string;
  status: SessionStatus | undefined;
}

export const partnerSessionKeys = {
  all: ["partner-sessions"] as const,
  experience: (experienceId: string) => [...partnerSessionKeys.all, experienceId] as const,
  list: (experienceId: string, params: SessionRangeParams) => [...partnerSessionKeys.experience(experienceId), "list", params] as const,
  participants: (experienceId: string, sessionId: string) => [...partnerSessionKeys.experience(experienceId), "participants", sessionId] as const,
};
