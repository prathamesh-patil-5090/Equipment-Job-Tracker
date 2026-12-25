import { handleApiError } from "@/lib/api-error";
import {
  getRulesCollection,
  WITHOUT_MONGO_ID,
} from "@/lib/collections";
import { ensureSeeded } from "@/lib/seed-db";

export const runtime = "nodejs";

export async function GET() {
  try {
    await ensureSeeded();
    const rulesCol = await getRulesCollection();
    const rules = await rulesCol
      .find({}, WITHOUT_MONGO_ID)
      .sort({ id: 1 })
      .toArray();
    return Response.json(rules);
  } catch (error) {
    return handleApiError(error, "Failed to load notification rules");
  }
}
