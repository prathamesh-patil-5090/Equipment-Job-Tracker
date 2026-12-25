import { handleApiError } from "@/lib/api-error";
import { getAlertsCollection } from "@/lib/collections";
import { ensureSeeded } from "@/lib/seed-db";

export const runtime = "nodejs";

export async function POST() {
  try {
    await ensureSeeded();
    const alertsCol = await getAlertsCollection();
    const result = await alertsCol.updateMany(
      { acknowledged: false },
      { $set: { acknowledged: true } }
    );
    return Response.json({
      ok: true,
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    return handleApiError(error, "Failed to acknowledge alerts");
  }
}
