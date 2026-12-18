import { PrismaClient } from "@prisma/client";

// Reuse one client across hot reloads in development; a fresh client per
// reload would exhaust the database connection pool.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
