import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError, fieldErrorsFromDetails, isApiError, UNKNOWN_ERROR_MESSAGE } from "@/lib/api-error";

export function applyApiError<Values extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<Values>,
  fields: readonly Path<Values>[],
): string | null {
  if (!isApiError(error)) return UNKNOWN_ERROR_MESSAGE;
  const fieldErrors = fieldErrorsFromDetails((error as ApiError).details);
  let assigned = 0;
  for (const field of fields) {
    const message = fieldErrors[field];
    if (message) {
      setError(field, { type: "server", message }, { shouldFocus: assigned === 0 });
      assigned += 1;
    }
  }
  if (assigned > 0 && error.code === "VALIDATION_FAILED") return null;
  return error.message;
}
