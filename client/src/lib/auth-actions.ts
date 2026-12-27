import { apolloClient } from "./apollo";
import { signIn, signOut, signUp } from "./auth-client";

/** Clear viewer-specific Apollo fields after an auth change. */
async function resetApolloAfterAuthChange() {
  await apolloClient.clearStore();
}

export async function signInWithEmail(input: {
  email: string;
  password: string;
  rememberMe?: boolean;
}) {
  const result = await signIn.email(input);
  if (!result.error) await resetApolloAfterAuthChange();
  return result;
}

export async function signUpWithEmail(input: { name: string; email: string; password: string }) {
  const result = await signUp.email(input);
  if (!result.error) await resetApolloAfterAuthChange();
  return result;
}

export async function signOutAndClearCache() {
  const result = await signOut();
  if (!result.error) await resetApolloAfterAuthChange();
  return result;
}
