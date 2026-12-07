import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// The libSQL client speaks both plain local SQLite files (file:./dev.db, the
// default for local dev - "runs locally with one command, no external
// services") and remote Turso databases (libsql://..., for when this is
// deployed somewhere without a persistent local filesystem, e.g. Vercel).
// Which one you get is entirely controlled by DATABASE_URL/DATABASE_AUTH_TOKEN
// in .env - no code change needed to switch.
function createPrismaClient() {
  const adapter = new PrismaLibSQL({
    url: process.env.DATABASE_URL ?? "file:./dev.db",
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
