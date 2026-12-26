export type DomainErrorCode =
  | "BAD_USER_INPUT"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "INTERNAL_SERVER_ERROR";

/**
 * Base class for expected business failures. Subclasses fix the GraphQL error
 * code, so callers never pass magic strings around. The transport layer only
 * needs to know this base type.
 */
export abstract class DomainError extends Error {
  readonly code: DomainErrorCode;

  protected constructor(message: string, code: DomainErrorCode) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

export class ValidationError extends DomainError {
  constructor(message: string) {
    super(message, "BAD_USER_INPUT");
  }
}

export class UnauthenticatedError extends DomainError {
  constructor(message = "You need to be signed in to do that.") {
    super(message, "UNAUTHENTICATED");
  }
}

export class ForbiddenError extends DomainError {
  constructor(message: string) {
    super(message, "FORBIDDEN");
  }
}

export class NotFoundError extends DomainError {
  constructor(message: string) {
    super(message, "NOT_FOUND");
  }
}

export class InternalError extends DomainError {
  constructor(message: string) {
    super(message, "INTERNAL_SERVER_ERROR");
  }
}
