import { createApp } from "./app";
import { connectDB, disconnectDB } from "./config/db";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { cloudinaryConfigured } from "./config/cloudinary";
import { seedDatabase } from "./seed/seed";

async function main() {
  const dbInfo = await connectDB();

  if (dbInfo.usingMemoryDb) {
    // No MONGODB_URI in development: boot a seeded in-memory demo database so
    // the whole stack runs locally with zero external services.
    const result = await seedDatabase({ verbose: false });
    logger.info(
      `Demo content seeded into the in-memory database (${Object.values(result.counts).reduce((a, b) => a + b, 0)} records).`
    );
    if (result.adminCreated) {
      logger.warn("──────────────────────────────────────────────────────────────");
      logger.warn(" DEMO ADMIN CREDENTIALS (in-memory mode — shown once per run)");
      logger.warn(`   Email:    ${result.adminEmail}`);
      logger.warn(`   Password: ${result.generatedAdminPassword ?? "(from ADMIN_PASSWORD env)"}`);
      logger.warn(" Set MONGODB_URI + ADMIN_PASSWORD in server/.env for persistent data.");
      logger.warn("──────────────────────────────────────────────────────────────");
    }
    logger.warn("Data resets on every restart in in-memory mode. Configure MONGODB_URI to persist changes.");
  } else {
    logger.info("Using MongoDB configured via MONGODB_URI. Run `npm run seed` to seed or refresh content.");
  }

  logger.info(`Media uploads: ${cloudinaryConfigured ? "Cloudinary" : "local disk fallback (server/uploads) — not for production"}`);

  const app = createApp();
  const server = app.listen(env.port, () => {
    logger.info(`Hitboss SA API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`${signal} received — closing server…`);
    server.close(async () => {
      try {
        await disconnectDB();
      } catch (error) {
        logger.error("Error while disconnecting from the database:", error);
      }
      process.exit(0);
    });
    // Force-exit if something keeps the event loop alive.
    setTimeout(() => process.exit(1), 8000).unref();
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("unhandledRejection", (reason) => {
    logger.error("Unhandled promise rejection:", reason);
  });
}

main().catch((error) => {
  logger.error("Fatal startup error:", error);
  process.exit(1);
});
