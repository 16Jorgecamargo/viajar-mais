export const NETWORK_ERROR_MESSAGE = "Não foi possível conectar. Tente novamente.";
export const UNKNOWN_ERROR_MESSAGE = "Algo saiu do roteiro. Tente novamente em instantes.";

export interface ApiErrorShape {
  status: number;
  code: string;
  message: string;
  details?: unknown;
}

export class ApiError extends Error implements ApiErrorShape {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor({ status, code, message, details }: ApiErrorShape) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isNetwork(): boolean {
    return this.code === "NETWORK_ERROR";
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

export function errorMessage(value: unknown): string {
  if (isApiError(value)) return value.message;
  return UNKNOWN_ERROR_MESSAGE;
}

export type FieldErrorMap = Record<string, string>;

export function fieldErrorsFromDetails(details: unknown): FieldErrorMap {
  const result: FieldErrorMap = {};
  if (!details) return result;
  if (Array.isArray(details)) {
    for (const entry of details) {
      if (!entry || typeof entry !== "object") continue;
      const record = entry as { path?: unknown; field?: unknown; message?: unknown };
      const rawPath = record.path ?? record.field;
      const path = Array.isArray(rawPath) ? rawPath.join(".") : typeof rawPath === "string" ? rawPath : null;
      if (path && typeof record.message === "string" && !result[path]) result[path] = record.message;
    }
    return result;
  }
  if (typeof details === "object") {
    const record = details as Record<string, unknown>;
    const nested = record.fieldErrors ?? record.fields;
    const source = nested && typeof nested === "object" ? (nested as Record<string, unknown>) : record;
    for (const [key, value] of Object.entries(source)) {
      if (typeof value === "string") result[key] = value;
      else if (Array.isArray(value) && typeof value[0] === "string") result[key] = value[0];
    }
  }
  return result;
}
