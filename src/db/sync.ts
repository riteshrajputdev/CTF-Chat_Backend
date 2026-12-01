/**
 * Syncs Sequelize models to the database.
 * Run once: npx ts-node src/db/sync.ts
 */
import { connectDB, syncDB } from "../config/sequelize";

async function run() {
  await connectDB();
  await syncDB();
  console.log("Done.");
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
