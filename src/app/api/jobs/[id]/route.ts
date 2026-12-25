import { handleApiError, jsonError } from "@/lib/api-error";
import {
  getJobsCollection,
  WITHOUT_MONGO_ID,
} from "@/lib/collections";
import { parseJobInput } from "@/lib/job-validation";
import { ensureSeeded } from "@/lib/seed-db";

export const runtime = "nodejs";

type JobRouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: JobRouteContext) {
  try {
    await ensureSeeded();
    const { id } = await context.params;
    const jobsCol = await getJobsCollection();
    const job = await jobsCol.findOne({ id }, WITHOUT_MONGO_ID);
    if (!job) return jsonError(`Job ${id} not found`, 404);
    return Response.json(job);
  } catch (error) {
    return handleApiError(error, "Failed to load job");
  }
}

export async function PATCH(request: Request, context: JobRouteContext) {
  try {
    await ensureSeeded();
    const { id } = await context.params;
    const parsed = parseJobInput(await request.json());
    if ("error" in parsed) return jsonError(parsed.error, 400);

    const { id: _ignored, ...updates } = parsed;
    if (Object.keys(updates).length === 0) {
      return jsonError("No valid fields to update", 400);
    }

    const jobsCol = await getJobsCollection();
    const result = await jobsCol.findOneAndUpdate(
      { id },
      { $set: updates },
      { returnDocument: "after", projection: { _id: 0 } }
    );

    if (!result) return jsonError(`Job ${id} not found`, 404);
    return Response.json(result);
  } catch (error) {
    return handleApiError(error, "Failed to update job");
  }
}

export async function PUT(request: Request, context: JobRouteContext) {
  try {
    await ensureSeeded();
    const { id } = await context.params;
    const parsed = parseJobInput(await request.json());
    if ("error" in parsed) return jsonError(parsed.error, 400);

    const jobsCol = await getJobsCollection();
    const existing = await jobsCol.findOne({ id }, WITHOUT_MONGO_ID);
    if (!existing) return jsonError(`Job ${id} not found`, 404);

    const nextJob = {
      ...existing,
      ...parsed,
      id,
    };

    await jobsCol.replaceOne({ id }, nextJob);
    return Response.json(nextJob);
  } catch (error) {
    return handleApiError(error, "Failed to replace job");
  }
}

export async function DELETE(_request: Request, context: JobRouteContext) {
  try {
    await ensureSeeded();
    const { id } = await context.params;
    const jobsCol = await getJobsCollection();
    const result = await jobsCol.deleteOne({ id });
    if (result.deletedCount === 0) {
      return jsonError(`Job ${id} not found`, 404);
    }
    return Response.json({ ok: true, id });
  } catch (error) {
    return handleApiError(error, "Failed to delete job");
  }
}
