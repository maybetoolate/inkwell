import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const apiTarget = process.env.VITE_API_TARGET ?? "http://localhost:4000";

// The proxy keeps browser requests same-origin in dev and preview, which means
// Better Auth session cookies work without any CORS setup on the client.
const proxy = {
  "/api": { target: apiTarget, changeOrigin: true },
  "/graphql": { target: apiTarget, changeOrigin: true },
};

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: "serve",
  },
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
});
