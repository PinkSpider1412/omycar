import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { expo } from '@better-auth/expo';
import { functionBaseUrl } from '@neon/env';
import { betterAuth } from 'better-auth';

import { db } from './db/client';
import * as schema from './db/schema';

// Testing in Expo Go sends exp://<your-ip>:8081 as the origin. Allowed while
// ALLOW_EXPO_GO is "true" in neon.ts; set it to "false" before publishing the app.
export const allowExpoGo = process.env.NODE_ENV === 'development' || process.env.ALLOW_EXPO_GO === 'true';

/**
 * Self-managed Better Auth, running inside the "api" Neon Function.
 * Email + password only for now; Google and Apple come later.
 */
export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL ?? functionBaseUrl('api'),
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: 'pg', schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 6 },
  plugins: [expo()],
  trustedOrigins: [
    'omycar://',
    ...(allowExpoGo ? ['exp://', 'exp://**', 'exp://192.168.*.*:*/**'] : []),
  ],
});
