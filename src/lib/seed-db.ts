import { Db } from "mongodb";
import { INITIAL_ALERTS, INITIAL_JOBS, INITIAL_RULES } from "../data/seed";
import {
  ensureIndexes,
  getAlertsCollection,
  getJobsCollection,
  getRulesCollection,
} from "./collections";
import { getDb } from "./mongodb";

export interface SeedCounts {
  jobs: number;
  rules: number;
  alerts: number;
}

export async function seedDatabase(options?: {
  db?: Db;
  replace?: boolean;
}): Promise<SeedCounts> {
  const db = options?.db ?? (await getDb());
  const replace = options?.replace ?? false;

  await ensureIndexes(db);

  const [jobs, rules, alerts] = await Promise.all([
    getJobsCollection(db),
    getRulesCollection(db),
    getAlertsCollection(db),
  ]);

  if (replace) {
    await Promise.all([
      jobs.deleteMany({}),
      rules.deleteMany({}),
      alerts.deleteMany({}),
    ]);
  }

  await Promise.all([
    ...INITIAL_JOBS.map((job) =>
      jobs.updateOne({ id: job.id }, { $set: job }, { upsert: true })
    ),
    ...INITIAL_RULES.map((rule) =>
      rules.updateOne({ id: rule.id }, { $set: rule }, { upsert: true })
    ),
    ...INITIAL_ALERTS.map((alert) =>
      alerts.updateOne({ id: alert.id }, { $set: alert }, { upsert: true })
    ),
  ]);

  return {
    jobs: await jobs.countDocuments(),
    rules: await rules.countDocuments(),
    alerts: await alerts.countDocuments(),
  };
}

export async function ensureSeeded(db?: Db): Promise<void> {
  const database = db ?? (await getDb());
  const jobs = await getJobsCollection(database);
  const count = await jobs.countDocuments();
  if (count === 0) {
    await seedDatabase({ db: database });
  } else {
    await ensureIndexes(database);
  }
}
