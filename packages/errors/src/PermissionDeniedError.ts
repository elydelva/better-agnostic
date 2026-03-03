import { BaseError } from "./BaseError.js";

export class PermissionDeniedError extends BaseError {
  readonly code = "FORBIDDEN";
  readonly statusCode = 403;

  constructor(action: string, scope?: string) {
    super(`Permission denied: ${action}${scope ? ` (${scope})` : ""}`, {
      expose: true,
      metadata: { action, scope },
    });
  }
}
