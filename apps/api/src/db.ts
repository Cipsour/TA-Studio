import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  __taStudioPrisma?: PrismaClient;
};

export const prisma: PrismaClient =
  globalForPrisma.__taStudioPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__taStudioPrisma = prisma;
}
