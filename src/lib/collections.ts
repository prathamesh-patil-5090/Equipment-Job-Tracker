import { Collection, Db } from "mongodb";
import { AlertLogEntry, Job, NotificationRule } from "../types/jobs";
import { getDb } from "./mongodb";

export const COLLECTIONS = {
  jobs: "jobs",
  rules: "rules",
  alerts: "alerts",
} as const;

export async function getJobsCollection(
  db?: Db
): Promise<Collection<Job>> {
  const database = db ?? (await getDb());
  return database.collection<Job>(COLLECTIONS.jobs);
}

export async function getRulesCollection(
  db?: Db
): Promise<Collection<NotificationRule>> {
  const database = db ?? (await getDb());
  return database.collection<NotificationRule>(COLLECTIONS.rules);
}

export async function getAlertsCollection(
  db?: Db
): Promise<Collection<AlertLogEntry>> {
  const database = db ?? (await getDb());
  return database.collection<AlertLogEntry>(COLLECTIONS.alerts);
}

export async function ensureIndexes(db?: Db): Promise<void> {
  const [jobs, rules, alerts] = await Promise.all([
    getJobsCollection(db),
    getRulesCollection(db),
    getAlertsCollection(db),
  ]);

  await Promise.all([
    jobs.createIndex({ id: 1 }, { unique: true }),
    rules.createIndex({ id: 1 }, { unique: true }),
    alerts.createIndex({ id: 1 }, { unique: true }),
    alerts.createIndex({ timestamp: -1 }),
    jobs.createIndex({ stage: 1, status: 1 }),
  ]);
}

export const WITHOUT_MONGO_ID = { projection: { _id: 0 } } as const;
