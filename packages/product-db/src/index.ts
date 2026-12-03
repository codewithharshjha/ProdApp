// import { PrismaClient } from "./generated/prisma/client.js";

// const globalForPrisma = globalThis as unknown as { prisma: InstanceType<typeof PrismaClient> | undefined };

// export const prisma =
//   globalForPrisma.prisma ??
//   new PrismaClient({
//     log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
//   });

// if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// export { PrismaClient };
import "dotenv/config";
import { readReplicas } from "@prisma/extension-read-replicas";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client.js";

// Primary: all writes, and reads that must see the latest data
const mainAdapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const mainClient = new PrismaClient({ adapter: mainAdapter });

// Replica: streaming standby of product_db (read-only), used for reads
const replicaAdapter = new PrismaPg({
  // connectionString: process.env.DATABASE_READ_URL!,
  connectionString:process.env.DATABASE_URL!,
});
const replicaClient = new PrismaClient({ adapter: replicaAdapter });

export const prisma = mainClient.$extends(
  readReplicas({
    replicas: [replicaClient],
  }),
);

