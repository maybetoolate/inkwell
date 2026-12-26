import type { execute as graphqlExecute, subscribe as graphqlSubscribe } from "graphql";
import type { Application, OperationController } from "graphql-modules";
import type { Plugin } from "graphql-yoga";

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return (
    (typeof value === "object" || typeof value === "function") &&
    value !== null &&
    "then" in value &&
    typeof (value as { then?: unknown }).then === "function"
  );
}

function isAsyncIterableValue(value: unknown): value is AsyncIterable<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    Symbol.asyncIterator in value &&
    typeof (value as { [Symbol.asyncIterator]?: unknown })[
      Symbol.asyncIterator
    ] === "function"
  );
}

function withControllerLifecycle<T>(
  iterable: AsyncIterable<T>,
  controller: OperationController,
): AsyncIterableIterator<T> {
  const iterator = iterable[Symbol.asyncIterator]();
  let finished = false;

  const destroy = () => {
    if (finished) return;
    finished = true;
    controller.destroy();
  };

  const finishedResult = (): IteratorResult<T> =>
    ({ value: undefined, done: true });

  const invoke = (
    operation: () => Promise<IteratorResult<T>> | IteratorResult<T>,
  ): Promise<IteratorResult<T>> => {
    if (finished) return Promise.resolve(finishedResult());
    return Promise.resolve().then(() => controller.ɵrunWithContext(operation));
  };

  return {
    [Symbol.asyncIterator]() {
      return this;
    },
    async next() {
      try {
        const result = await invoke(() => iterator.next());
        if (result.done) destroy();
        return result;
      } catch (error) {
        destroy();
        throw error;
      }
    },
    async return(value?: unknown) {
      try {
        if (finished) return finishedResult();
        const result =
          (await invoke(
            () => iterator.return?.(value) ?? Promise.resolve(finishedResult()),
          )) ?? finishedResult();
        return result;
      } finally {
        destroy();
      }
    },
    async throw(error?: unknown) {
      try {
        if (finished) throw error;
        return await invoke(
          () => iterator.throw?.(error) ?? Promise.reject(error),
        );
      } finally {
        destroy();
      }
    },
  };
}

function withResolvedResultLifecycle(
  result: unknown,
  controller: OperationController,
): unknown {
  if (isAsyncIterableValue(result)) {
    return withControllerLifecycle(result, controller);
  }
  controller.destroy();
  return result;
}

function withResultLifecycle(
  result: unknown,
  controller: OperationController,
): unknown {
  if (isPromiseLike(result)) {
    return Promise.resolve(result).then(
      (resolved) => withResolvedResultLifecycle(resolved, controller),
      (error: unknown) => {
        controller.destroy();
        throw error;
      },
    );
  }
  return withResolvedResultLifecycle(result, controller);
}

/**
 * Envelop plugin that registers the GraphQL Modules schema and keeps each
 * operation's context and injector alive until incremental (@defer/@stream)
 * delivery finishes. `@envelop/graphql-modules` destroys the operation as soon
 * as the initial execute promise resolves, which clears CONTEXT (session and
 * DataLoaders) before deferred payload resolvers run under GraphQL 17.
 */
export function useGraphQLModulesWithLifecycle(
  application: Application,
): Plugin {
  return {
    onPluginInit({ setSchema }) {
      setSchema(application.schema);
    },
    onExecute({ setExecuteFn, executeFn }) {
      setExecuteFn((args) => {
        const controller = application.createOperationController({
          context: args.contextValue,
          autoDestroy: false,
        });
        try {
          const execute = application.createExecution({
            execute: executeFn as unknown as typeof graphqlExecute,
            controller,
          });
          const result = execute(args);
          return withResultLifecycle(result, controller);
        } catch (error) {
          controller.destroy();
          throw error;
        }
      });
    },
    onSubscribe({ setSubscribeFn, subscribeFn }) {
      setSubscribeFn(
        application.createSubscription({
          subscribe: subscribeFn as unknown as typeof graphqlSubscribe,
        }) as typeof subscribeFn,
      );
    },
  };
}
