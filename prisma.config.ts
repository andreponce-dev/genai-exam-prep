import { defineConfig } from "prisma/config";
import { PrismaLibSQL } from "@prisma/adapter-libsql";

// A prisma.config.ts file opts out of Prisma's automatic .env loading, so we
// load it ourselves for local dev - harmless no-op in prod, where real env
// vars (Vercel) are already present and no .env file exists.
try {
  process.loadEnvFile(".env");
} catch {
  // no .env file (e.g. production) - env vars come from the platform instead
}

// Lets `prisma migrate` / `prisma db seed` talk to the same database the app
// uses at runtime (local SQLite file in dev, remote Turso in production) via
// DATABASE_URL / DATABASE_AUTH_TOKEN - no separate migration-only config.
export default defineConfig({
  schema: "prisma/schema.prisma",
  experimental: { adapter: true },
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
  engine: "js",
  adapter: async () =>
    new PrismaLibSQL({
      url: process.env.DATABASE_URL ?? "file:./dev.db",
      authToken: process.env.DATABASE_AUTH_TOKEN,
    }),
});
