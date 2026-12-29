import { createModule, gql } from "graphql-modules";
import { CryptoIdGenerator } from "../../../infrastructure/crypto-id-generator.ts";
import { PinoLogger } from "../../../infrastructure/pino-logger.ts";
import { SystemClock } from "../../../infrastructure/system-clock.ts";
import { Clock, IdGenerator, Logger } from "../../../services/ports.ts";
import { ServiceEnvironment } from "../../../services/service-base.ts";

/**
 * Cross-cutting schema features and side-effect port bindings shared by every
 * domain module. `@defer` is used by the client to stream post comments after
 * the article.
 */
export const sharedModule = createModule({
  id: "shared",
  typeDefs: gql`
    directive @defer(if: Boolean! = true, label: String) on FRAGMENT_SPREAD | INLINE_FRAGMENT
  `,
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: IdGenerator, useClass: CryptoIdGenerator },
    { provide: Logger, useClass: PinoLogger },
    { provide: ServiceEnvironment, useClass: ServiceEnvironment },
  ],
});
