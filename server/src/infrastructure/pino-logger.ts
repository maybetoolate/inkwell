import "reflect-metadata";
import { Injectable } from "graphql-modules";
import pino, { type Logger as PinoInstance } from "pino";
import { LOG_LEVEL } from "../env.ts";
import type { Logger, LogFields } from "../services/ports.ts";

type LogMethod = "debug" | "info" | "warn" | "error";

/**
 * Logger adapter backed by Pino. Output is newline-delimited JSON, so every
 * line carries the service name, level, timestamp, message, and structured
 * fields for log aggregators. Reads `LOG_LEVEL` directly so graphql-modules
 * can construct it as a zero-argument class provider.
 */
@Injectable()
export class PinoLogger implements Logger {
  private readonly pino: PinoInstance;

  constructor() {
    this.pino = pino({
      level: LOG_LEVEL,
      base: { service: "inkwell" },
    });
  }

  debug(message: string, fields?: LogFields): void {
    this.write("debug", message, fields);
  }

  info(message: string, fields?: LogFields): void {
    this.write("info", message, fields);
  }

  warn(message: string, fields?: LogFields): void {
    this.write("warn", message, fields);
  }

  error(message: string, fields?: LogFields): void {
    this.write("error", message, fields);
  }

  private write(method: LogMethod, message: string, fields?: LogFields): void {
    if (fields) {
      this.pino[method](fields, message);
    } else {
      this.pino[method](message);
    }
  }
}
