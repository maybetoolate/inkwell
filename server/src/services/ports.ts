/**
 * Small ports for side effects the services need. Keeping them behind
 * abstract classes lets tests or future adapters substitute deterministic
 * clock, id generation, or logging without touching business logic, and lets
 * them double as DI tokens for graphql-modules' class providers.
 */

export abstract class Clock {
  abstract now(): Date;
}

export abstract class IdGenerator {
  abstract generate(): string;
}

export type LogFields = Record<string, unknown>;

/** Structured logger port; adapters can write to Pino, tests, or another sink. */
export abstract class Logger {
  abstract debug(message: string, fields?: LogFields): void;
  abstract info(message: string, fields?: LogFields): void;
  abstract warn(message: string, fields?: LogFields): void;
  abstract error(message: string, fields?: LogFields): void;
}

/** Discards every log event. Used when a caller has no logger configured. */
export const NOOP_LOGGER: Logger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
};

export interface RegistrationData {
  name: string;
  email: string;
  password: string;
}

export interface RegisteredUser {
  id: string;
}

export interface UserRegistrar {
  register(data: RegistrationData): Promise<RegisteredUser>;
}
