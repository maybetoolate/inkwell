import "reflect-metadata";
import { Injectable } from "graphql-modules";
import type { Clock } from "../services/ports.ts";

/** Production clock backed by the system time. */
@Injectable({ global: true })
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
