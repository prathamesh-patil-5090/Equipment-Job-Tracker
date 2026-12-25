import { handleApiError, jsonError } from "@/lib/api-error";
import {
  getJobsCollection,
  WITHOUT_MONGO_ID,
} from "@/lib/collections";
import { getNextJobId } from "@/lib/format";
import { missingCreateFields, parseJobInput } from "@/lib/job-validation";
import { ensureSeeded } from "@/lib/seed-db";
import { Job } from "@/types/jobs";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await ensureSeeded();
    const url = new URL(request.url);
    const stage = url.searchParams.get("stage");
    const status = url.searchParams.get("status");
    const q = url.searchParams.get("q")?.trim().toLowerCase();

    const filter: Record<string, unknown> = {};
    if (stage) filter.stage = stage;
    if (status) filter.status = status;

    const jobsCol = await getJobsCollection();
    let jobs = await jobsCol
      .find(filter, WITHOUT_MONGO_ID)
      .sort({ createdAt: -1, id: 1 })
      .toArray();

    if (q) {
      jobs = jobs.filter((job) =>
        `${job.id} ${job.equipmentName} ${job.client} ${job.poNumber} ${job.supervisor} ${job.stage}`
          .toLowerCase()
          .includes(q)
      );
    }

    return Response.json(jobs);
  } catch (error) {
    return handleApiError(error, "Failed to load jobs");
  }
}

export async function POST(request: Request) {
  try {
    await ensureSeeded();
    const parsed = parseJobInput(await request.json());
    if ("error" in parsed) return jsonError(parsed.error, 400);

    const missing = missingCreateFields(parsed);
    if (missing.length > 0) {
      return jsonError(`Missing required fields: ${missing.join(", ")}`, 400);
    }

    const jobsCol = await getJobsCollection();
    const existing = await jobsCol
      .find({}, { projection: { id: 1, _id: 0 } })
      .toArray();
    const id = parsed.id ?? getNextJobId(existing.map((job) => job.id));

    const duplicate = await jobsCol.findOne({ id });
    if (duplicate) {
      return jsonError(`Job ${id} already exists`, 409);
    }

    const now = new Date();
    const job: Job = {
      id,
      client: parsed.client!,
      equipmentName: parsed.equipmentName!,
      poNumber: parsed.poNumber!,
      stage: parsed.stage!,
      supervisor: parsed.supervisor!,
      targetDate: parsed.targetDate!,
      status: parsed.status!,
      delayReason: parsed.delayReason ?? "",
      materialGrade: parsed.materialGrade!,
      designSpec: parsed.designSpec!,
      quantity: parsed.quantity!,
      weightKg: parsed.weightKg!,
      createdAt: parsed.createdAt ?? now.toISOString().slice(0, 10),
      activityLog: parsed.activityLog ?? [],
    };

    await jobsCol.insertOne(job);
    return Response.json(job, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Failed to create job");
  }
}
