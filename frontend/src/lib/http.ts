import axios, { AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from "axios";
import { ApiError, NETWORK_ERROR_MESSAGE, UNKNOWN_ERROR_MESSAGE } from "@/lib/api-error";

type RetriableConfig = InternalAxiosRequestConfig & { retried?: boolean; skipRefresh?: boolean };

export type RequestOptions = AxiosRequestConfig & { skipRefresh?: boolean };

export const http = axios.create({
  baseURL: "/api/v1",
  withCredentials: true,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
  timeout: 20000,
});

const refreshExcluded = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout", "/auth/forgot-password", "/auth/reset-password"];

let refreshInFlight: Promise<boolean> | null = null;
let sessionStartInFlight: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  if (sessionStartInFlight) return sessionStartInFlight;
  if (!refreshInFlight) {
    refreshInFlight = http
      .post("/auth/refresh", undefined, { skipRefresh: true } as RequestOptions)
      .then(() => true)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

export async function startSession<T>(request: () => Promise<T>): Promise<T> {
  if (refreshInFlight) await refreshInFlight;
  const pending = request();
  const started = pending.then(
    () => true,
    () => false,
  );
  sessionStartInFlight = started;
  void started.finally(() => {
    if (sessionStartInFlight === started) sessionStartInFlight = null;
  });
  return pending;
}

const sessionExpiredListeners = new Set<() => void>();

export function onSessionExpired(listener: () => void): () => void {
  sessionExpiredListeners.add(listener);
  return () => sessionExpiredListeners.delete(listener);
}

function normalizeError(error: AxiosError): ApiError {
  if (!error.response) {
    return new ApiError({ status: 0, code: "NETWORK_ERROR", message: NETWORK_ERROR_MESSAGE });
  }
  const { status, data } = error.response;
  const body = data && typeof data === "object" ? (data as { error?: { code?: unknown; message?: unknown; details?: unknown } }) : null;
  const payload = body?.error;
  if (payload && typeof payload.code === "string") {
    return new ApiError({
      status,
      code: payload.code,
      message: typeof payload.message === "string" && payload.message ? payload.message : UNKNOWN_ERROR_MESSAGE,
      details: payload.details,
    });
  }
  if (status >= 500) {
    return new ApiError({ status, code: "NETWORK_ERROR", message: NETWORK_ERROR_MESSAGE });
  }
  if (status === 429) {
    return new ApiError({ status, code: "RATE_LIMITED", message: "Muitas tentativas seguidas. Aguarde um minuto e tente de novo." });
  }
  return new ApiError({ status, code: "UNKNOWN_ERROR", message: UNKNOWN_ERROR_MESSAGE });
}

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const url = config?.url ?? "";
    const canRefresh =
      error.response?.status === 401 &&
      config &&
      !config.retried &&
      !config.skipRefresh &&
      !refreshExcluded.some((path) => url.startsWith(path));
    if (canRefresh) {
      config.retried = true;
      const refreshed = await refreshSession();
      if (refreshed) return http.request(config);
      sessionExpiredListeners.forEach((listener) => listener());
    }
    return Promise.reject(normalizeError(error));
  },
);
