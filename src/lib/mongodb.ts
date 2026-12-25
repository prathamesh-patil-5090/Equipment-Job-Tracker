import { Db, MongoClient } from "mongodb";

const DB_NAME = process.env.MONGODB_DB || "equipment_job_tracker";

declare global {
  // Cache the client across hot reloads in development.
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

function getMongoUri(): string {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set");
  }
  return uri;
}

export async function getMongoClient(): Promise<MongoClient> {
  if (!global._mongoClientPromise) {
    const client = new MongoClient(getMongoUri());
    global._mongoClientPromise = client.connect();
  }
  return global._mongoClientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(DB_NAME);
}

export async function closeMongoClient(): Promise<void> {
  if (!global._mongoClientPromise) return;
  const client = await global._mongoClientPromise;
  await client.close();
  global._mongoClientPromise = undefined;
}

export function getMongoDbName(): string {
  return DB_NAME;
}
