import { handleApiError, jsonError } from "@/lib/api-error";
import {
  getRulesCollection,
  WITHOUT_MONGO_ID,
} from "@/lib/collections";
import { ensureSeeded } from "@/lib/seed-db";
import { NotificationRule } from "@/types/jobs";

export const runtime = "nodejs";

type RuleRouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RuleRouteContext) {
  try {
    await ensureSeeded();
    const { id } = await context.params;
    const rulesCol = await getRulesCollection();
    const rule = await rulesCol.findOne({ id }, WITHOUT_MONGO_ID);
    if (!rule) return jsonError(`Rule ${id} not found`, 404);
    return Response.json(rule);
  } catch (error) {
    return handleApiError(error, "Failed to load notification rule");
  }
}

export async function PATCH(request: Request, context: RuleRouteContext) {
  try {
    await ensureSeeded();
    const { id } = await context.params;
    const body = (await request.json()) as Partial<NotificationRule>;

    const updates: Partial<NotificationRule> = {};
    if (typeof body.enabled === "boolean") updates.enabled = body.enabled;
    if (typeof body.triggerCount === "number") {
      updates.triggerCount = body.triggerCount;
    }
    if (typeof body.name === "string") updates.name = body.name;
    if (typeof body.description === "string") {
      updates.description = body.description;
    }
    if (typeof body.recipient === "string") updates.recipient = body.recipient;
    if (typeof body.channel === "string") updates.channel = body.channel;

    if (Object.keys(updates).length === 0) {
      return jsonError("No valid fields to update", 400);
    }

    const rulesCol = await getRulesCollection();
    const result = await rulesCol.findOneAndUpdate(
      { id },
      { $set: updates },
      { returnDocument: "after", projection: { _id: 0 } }
    );

    if (!result) return jsonError(`Rule ${id} not found`, 404);
    return Response.json(result);
  } catch (error) {
    return handleApiError(error, "Failed to update notification rule");
  }
}
