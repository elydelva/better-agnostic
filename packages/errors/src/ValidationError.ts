import { BaseError } from "./BaseError.js";

export class ValidationError extends BaseError {
  readonly code = "VALIDATION_ERROR";
  readonly statusCode = 400;

  constructor(message: string, options?: { metadata?: { issues?: unknown[] } }) {
    super(message, { expose: true, metadata: options?.metadata });
  }
}
