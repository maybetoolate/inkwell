import type * as Types from "../schema-types.ts";
import type * as gm from "graphql-modules";
export interface MiddlewareMap {
  '*'?: {
    '*'?: gm.Middleware[];
  };
};