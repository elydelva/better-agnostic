import { BaseError } from "./BaseError.js";

export { BaseError } from "./BaseError.js";
export { ValidationError } from "./ValidationError.js";
export { PermissionDeniedError } from "./PermissionDeniedError.js";
export { RateLimitError } from "./RateLimitError.js";

export function isBaseError(err: unknown): err is BaseError {
  return err instanceof BaseError;
}

export interface ErrorJsonPayload {
  code: string;
  message: string;
  retryAfter?: number;
  issues?: unknown[];
}

export function toJsonPayload(err: BaseError): ErrorJsonPayload {
  const payload: ErrorJsonPayload = {
    code: err.code,
    message: err.message,
  };
  if (err.retryAfter != null) {
    payload.retryAfter = err.retryAfter;
  }
  if (err.metadata?.issues != null) {
    payload.issues = err.metadata.issues as unknown[];
  }
  return payload;
}
