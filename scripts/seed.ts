import { seedDatabase } from "../src/lib/seed-db";
import {
  closeMongoClient,
  getMongoDbName,
  getMongoClient,
} from "../src/lib/mongodb";

async function main() {
  const replace = process.argv.includes("--replace");

  await getMongoClient();
  const counts = await seedDatabase({ replace });

  console.log(
    `Seeded MongoDB database "${getMongoDbName()}" (${replace ? "replaced" : "upserted"}).`
  );
  console.log(
    `jobs=${counts.jobs} rules=${counts.rules} alerts=${counts.alerts}`
  );
}

main()
  .catch((error) => {
    console.error(
      "MongoDB seed failed:",
      error instanceof Error ? error.message : error
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeMongoClient();
  });
