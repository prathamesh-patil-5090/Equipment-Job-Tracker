import { handleApiError, jsonError } from "@/lib/api-error";
import {
  getAlertsCollection,
  WITHOUT_MONGO_ID,
} from "@/lib/collections";
import { ensureSeeded } from "@/lib/seed-db";

export const runtime = "nodejs";

type AlertRouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: AlertRouteContext) {
  try {
    await ensureSeeded();
    const { id } = await context.params;
    const alertsCol = await getAlertsCollection();
    const alert = await alertsCol.findOne({ id }, WITHOUT_MONGO_ID);
    if (!alert) return jsonError(`Alert ${id} not found`, 404);
    return Response.json(alert);
  } catch (error) {
    return handleApiError(error, "Failed to load alert");
  }
}

export async function PATCH(request: Request, context: AlertRouteContext) {
  try {
    await ensureSeeded();
    const { id } = await context.params;
    const body = (await request.json()) as { acknowledged?: boolean };

    if (typeof body.acknowledged !== "boolean") {
      return jsonError("acknowledged must be a boolean", 400);
    }

    const alertsCol = await getAlertsCollection();
    const result = await alertsCol.findOneAndUpdate(
      { id },
      { $set: { acknowledged: body.acknowledged } },
      { returnDocument: "after", projection: { _id: 0 } }
    );

    if (!result) return jsonError(`Alert ${id} not found`, 404);
    return Response.json(result);
  } catch (error) {
    return handleApiError(error, "Failed to update alert");
  }
}

export async function DELETE(_request: Request, context: AlertRouteContext) {
  try {
    await ensureSeeded();
    const { id } = await context.params;
    const alertsCol = await getAlertsCollection();
    const result = await alertsCol.deleteOne({ id });
    if (result.deletedCount === 0) {
      return jsonError(`Alert ${id} not found`, 404);
    }
    return Response.json({ ok: true, id });
  } catch (error) {
    return handleApiError(error, "Failed to delete alert");
  }
}
