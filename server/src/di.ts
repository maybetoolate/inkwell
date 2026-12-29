import { Inject as GraphQLModulesInject } from "graphql-modules";
import type { InjectionToken } from "graphql-modules";

type AnyToken<T> = InjectionToken<T> | (abstract new (...args: never[]) => T);

/**
 * `graphql-modules`' `Inject` type accepts only non-abstract constructors, but
 * abstract classes are valid DI tokens at runtime. This alias widens the type
 * without changing the decorator behaviour.
 */
export function Inject<T>(token: AnyToken<T>): ParameterDecorator {
  return GraphQLModulesInject(token as unknown as InjectionToken<T>);
}
