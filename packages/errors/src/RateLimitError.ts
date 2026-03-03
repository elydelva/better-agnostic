import { BaseError } from "./BaseError.js";

export class RateLimitError extends BaseError {
  readonly code = "RATE_LIMIT";
  readonly statusCode = 429;

  constructor(retryAfter?: number) {
    super("Rate limit exceeded", { expose: true, retryAfter });
  }
}
