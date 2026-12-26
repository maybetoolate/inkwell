/**
 * In development the Vite proxy forwards /api and /graphql to the server,
 * so relative URLs keep cookies first-party. Set VITE_API_URL when the client
 * and API are deployed on different origins.
 */
export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(
  /\/$/,
  "",
);
