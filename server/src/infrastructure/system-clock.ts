import type { Clock } from "../services/ports.ts";

/** Production clock backed by the system time. */
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
