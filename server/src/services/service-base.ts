import "reflect-metadata";
import { Injectable } from "graphql-modules";
import { Inject } from "../di.ts";
import { Clock, IdGenerator, Logger } from "./ports.ts";

/** Shared side-effect ports injected into use-case services. */
@Injectable({ global: true })
export class ServiceEnvironment {
  readonly clock: Clock;
  readonly ids: IdGenerator;
  readonly logger: Logger;

  constructor(
    @Inject(Clock) clock: Clock,
    @Inject(IdGenerator) ids: IdGenerator,
    @Inject(Logger) logger: Logger,
  ) {
    this.clock = clock;
    this.ids = ids;
    this.logger = logger;
  }
}

/** Base class that exposes the shared side-effect ports to services. */
export abstract class ServiceBase {
  protected readonly clock: Clock;
  protected readonly ids: IdGenerator;
  protected readonly logger: Logger;

  constructor(environment: ServiceEnvironment) {
    this.clock = environment.clock;
    this.ids = environment.ids;
    this.logger = environment.logger;
  }
}
