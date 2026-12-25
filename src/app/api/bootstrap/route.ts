import { handleApiError } from "@/lib/api-error";
import {
  getAlertsCollection,
  getJobsCollection,
  getRulesCollection,
  WITHOUT_MONGO_ID,
} from "@/lib/collections";
import { ensureSeeded } from "@/lib/seed-db";

export const runtime = "nodejs";

export async function GET() {
  try {
    await ensureSeeded();

    const [jobsCol, rulesCol, alertsCol] = await Promise.all([
      getJobsCollection(),
      getRulesCollection(),
      getAlertsCollection(),
    ]);

    const [jobs, rules, alerts] = await Promise.all([
      jobsCol.find({}, WITHOUT_MONGO_ID).sort({ createdAt: -1, id: 1 }).toArray(),
      rulesCol.find({}, WITHOUT_MONGO_ID).sort({ id: 1 }).toArray(),
      alertsCol.find({}, WITHOUT_MONGO_ID).sort({ timestamp: -1 }).toArray(),
    ]);

    return Response.json({ jobs, rules, alerts });
  } catch (error) {
    return handleApiError(error, "Failed to load tracker data");
  }
}
