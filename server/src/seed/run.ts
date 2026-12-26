/**
 * CLI seed runner:  npm run seed            (idempotent upsert)
 *                  npm run seed -- --fresh  (wipe + reseed)
 *
 * Uses MONGODB_URI from server/.env. If MONGODB_URI is not set in development,
 * it seeds a temporary in-memory database (which disappears when the script
 * exits) and warns that the data is not persisted.
 */
import { connectDB, disconnectDB } from "../config/db";
import { logger } from "../config/logger";
import { describeTarget, seedDatabase } from "./seed";

async function main() {
  const fresh = process.argv.includes("--fresh");
  const info = await connectDB();

  if (info.usingMemoryDb) {
    logger.warn(
      "MONGODB_URI is not configured. Seeding a TEMPORARY in-memory database — data will be discarded when this script exits. " +
        "Set MONGODB_URI in server/.env to persist the seed."
    );
  } else {
    logger.info(`Seeding database at ${describeTarget()}${fresh ? " (fresh reset)" : ""}…`);
  }

  const result = await seedDatabase({ fresh, verbose: true });

  // eslint-disable-next-line no-console
  console.log("\n──────────────────────────────────────────────────────────────");
  // eslint-disable-next-line no-console
  console.log(" Seed complete:", result.counts);
  // eslint-disable-next-line no-console
  console.log(` Admin email: ${result.adminEmail}`);
  if (result.adminCreated && result.generatedAdminPassword) {
    // eslint-disable-next-line no-console
    console.log(` Generated admin password (shown once): ${result.generatedAdminPassword}`);
    // eslint-disable-next-line no-console
    console.log(" Sign in at /admin/login and change it immediately (Accounts → your profile, or set ADMIN_PASSWORD).");
  } else if (result.adminCreated) {
    // eslint-disable-next-line no-console
    console.log(" Admin password: taken from ADMIN_PASSWORD environment variable.");
  }
  // eslint-disable-next-line no-console
  console.log("──────────────────────────────────────────────────────────────\n");

  await disconnectDB();
}

main().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error("Seed failed:", error);
  try {
    await disconnectDB();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
