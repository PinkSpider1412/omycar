import { defineConfig } from 'drizzle-kit';

// Migrations use the direct (unpooled) connection, read from .env.local (never committed).
process.loadEnvFile('.env.local');

export default defineConfig({
  dialect: 'postgresql',
  schema: './server/db/schema.ts',
  out: './server/db/migrations',
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED! },
});
