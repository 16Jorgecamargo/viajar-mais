import type {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  MessageResponse,
  RegisterInput,
  RegisterResult,
  ResendVerificationInput,
  VerifyEmailInput,
  ResetPasswordInput,
  SessionUser,
} from "@viajar/contracts";
import { isApiError } from "@/lib/api-error";
import { http, startSession } from "@/lib/http";

interface UserEnvelope {
  user: SessionUser;
}

export async function register(input: RegisterInput): Promise<RegisterResult> {
  const { data } = await startSession(() => http.post<RegisterResult>("/auth/register", input));
  return data;
}

export async function verifyEmail(input: VerifyEmailInput): Promise<SessionUser> {
  const { data } = await startSession(() => http.post<UserEnvelope>("/auth/verify-email", input));
  return data.user;
}

export async function resendVerification(input: ResendVerificationInput): Promise<MessageResponse> {
  const { data } = await http.post<MessageResponse>("/auth/resend-verification", input);
  return data;
}

export async function login(input: LoginInput): Promise<SessionUser> {
  const { data } = await startSession(() => http.post<UserEnvelope>("/auth/login", input));
  return data.user;
}

export async function refresh(): Promise<SessionUser> {
  const { data } = await http.post<UserEnvelope>("/auth/refresh");
  return data.user;
}

export async function logout(): Promise<void> {
  await http.post("/auth/logout");
}

export async function fetchMe(): Promise<SessionUser | null> {
  try {
    const { data } = await http.get<UserEnvelope>("/auth/me");
    return data.user;
  } catch (error) {
    if (isApiError(error) && error.status === 401) return null;
    throw error;
  }
}

export async function forgotPassword(input: ForgotPasswordInput): Promise<MessageResponse> {
  const { data } = await http.post<MessageResponse>("/auth/forgot-password", input);
  return data;
}

export async function resetPassword(input: ResetPasswordInput): Promise<MessageResponse> {
  const { data } = await http.post<MessageResponse>("/auth/reset-password", input);
  return data;
}

export async function changePassword(input: ChangePasswordInput): Promise<MessageResponse> {
  const { data } = await http.patch<MessageResponse>("/auth/password", input);
  return data;
}
