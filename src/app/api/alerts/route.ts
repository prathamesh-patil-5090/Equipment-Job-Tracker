import { handleApiError, jsonError } from "@/lib/api-error";
import {
  getAlertsCollection,
  WITHOUT_MONGO_ID,
} from "@/lib/collections";
import { createEntryId } from "@/lib/format";
import { ensureSeeded } from "@/lib/seed-db";
import { AlertLogEntry } from "@/types/jobs";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await ensureSeeded();
    const url = new URL(request.url);
    const acknowledged = url.searchParams.get("acknowledged");
    const jobId = url.searchParams.get("jobId");

    const filter: Record<string, unknown> = {};
    if (acknowledged === "true") filter.acknowledged = true;
    if (acknowledged === "false") filter.acknowledged = false;
    if (jobId) filter.jobId = jobId;

    const alertsCol = await getAlertsCollection();
    const alerts = await alertsCol
      .find(filter, WITHOUT_MONGO_ID)
      .sort({ timestamp: -1 })
      .toArray();
    return Response.json(alerts);
  } catch (error) {
    return handleApiError(error, "Failed to load alerts");
  }
}

export async function POST(request: Request) {
  try {
    await ensureSeeded();
    const body = (await request.json()) as Partial<AlertLogEntry>;

    if (!body.jobId || !body.equipmentName || !body.ruleName || !body.message) {
      return jsonError(
        "jobId, equipmentName, ruleName, and message are required",
        400
      );
    }

    const alert: AlertLogEntry = {
      id: body.id ?? createEntryId("alrt"),
      timestamp: body.timestamp ?? new Date().toISOString(),
      jobId: body.jobId,
      equipmentName: body.equipmentName,
      ruleId: body.ruleId,
      ruleName: body.ruleName,
      message: body.message,
      recipient: body.recipient ?? "Operations Head",
      severity: body.severity ?? "info",
      acknowledged: Boolean(body.acknowledged),
    };

    const alertsCol = await getAlertsCollection();
    await alertsCol.insertOne(alert);
    return Response.json(alert, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Failed to create alert");
  }
}
