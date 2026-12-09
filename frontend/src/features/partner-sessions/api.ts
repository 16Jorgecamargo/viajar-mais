import type {
  BulkSessionsInput,
  BulkSessionsResult,
  CreateSessionInput,
  PartnerSession,
  PartnerSessionList,
  SessionParticipants,
  UpdateSessionInput,
} from "@viajar/contracts";
import { http } from "@/lib/http";
import type { SessionRangeParams } from "./keys";

function base(experienceId: string): string {
  return `/partner/experiences/${experienceId}/sessions`;
}

export async function listSessions(experienceId: string, params: SessionRangeParams): Promise<PartnerSessionList> {
  const { data } = await http.get<PartnerSessionList>(base(experienceId), {
    params: { from: params.from, to: params.to, ...(params.status ? { status: params.status } : {}) },
  });
  return data;
}

export async function createSession(experienceId: string, input: CreateSessionInput): Promise<PartnerSession> {
  const { data } = await http.post<PartnerSession>(base(experienceId), input);
  return data;
}

export async function createBulkSessions(experienceId: string, input: BulkSessionsInput): Promise<BulkSessionsResult> {
  const { data } = await http.post<BulkSessionsResult>(`${base(experienceId)}/bulk`, input);
  return data;
}

export async function updateSession(experienceId: string, sessionId: string, input: UpdateSessionInput): Promise<PartnerSession> {
  const { data } = await http.patch<PartnerSession>(`${base(experienceId)}/${sessionId}`, input);
  return data;
}

export async function cancelSession(experienceId: string, sessionId: string): Promise<PartnerSession> {
  const { data } = await http.post<PartnerSession>(`${base(experienceId)}/${sessionId}/cancel`);
  return data;
}

export async function getSessionParticipants(experienceId: string, sessionId: string): Promise<SessionParticipants> {
  const { data } = await http.get<SessionParticipants>(`${base(experienceId)}/${sessionId}/participants`);
  return data;
}
