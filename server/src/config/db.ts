import mongoose from "mongoose";
import { env } from "./env";
import { logger } from "./logger";

let memoryServer: { getUri: () => string; stop: () => Promise<boolean> } | null = null;

export interface DbInfo {
  usingMemoryDb: boolean;
}

/**
 * Connects to MongoDB.
 * - If MONGODB_URI is set, connects to that database (Atlas in production).
 * - Otherwise, in development, boots an in-memory MongoDB instance so the
 *   full application can run locally without installing MongoDB.
 */
export async function connectDB(): Promise<DbInfo> {
  if (env.mongoUri) {
    mongoose.set("strictQuery", true);
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 12000 });
    logger.info("Connected to MongoDB");
    return { usingMemoryDb: false };
  }

  if (env.isProd) {
    throw new Error("MONGODB_URI must be configured in production.");
  }

  // Development-only in-memory database.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { MongoMemoryServer } = require("mongodb-memory-server");
  const server = await MongoMemoryServer.create({ instance: { dbName: "hitbosssa" } });
  memoryServer = server;
  const uri = server.getUri();
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 12000 });
  logger.info("Connected to in-memory MongoDB (development demo mode)");
  return { usingMemoryDb: true };
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
