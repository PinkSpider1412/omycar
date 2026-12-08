import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  // Declare your Neon services here
  preview: {
    realtime: true,
  },
  auth: true,
  aiGateway: true,
  functions: {
    // OMYCAR API: Better Auth (email sign-in) + car and logs endpoints.
    api: {
      name: "OMYCAR API",
      source: "./server/index.ts",
      env: {
        BETTER_AUTH_SECRET: { value: process.env.BETTER_AUTH_SECRET, required: true },
        // Lets the app sign in from Expo Go during development. Set to "false" before publishing.
        ALLOW_EXPO_GO: "true",
        // Voice logging (speech-to-text + extraction). Put the key in .env.local, never in git.
        OPENAI_API_KEY: { value: process.env.OPENAI_API_KEY, required: true },
      },
    },
  },
  buckets: {
    // "private" is the default; use "public_read" for anonymous reads
    uploads: { access: "private" },
  },
  // Branch policy: per-branch tuning
  branch: (branch) => {
    if (branch.isDefault) {
      // Default branch: no overrides, uses project defaults
      return {};
    }
    if (!branch.exists) {
      // New non-default branches: auto-expire
      // Run `neon checkout <name>` to create a new branch with these settings
      return { ttl: "7d" };
    }
    // Existing branch: no changes
    return {};
  },
});
