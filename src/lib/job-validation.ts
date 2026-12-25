import {
  Job,
  JobStage,
  JobStatus,
  STAGES,
  STATUSES,
} from "@/types/jobs";

export function isJobStage(value: unknown): value is JobStage {
  return typeof value === "string" && (STAGES as readonly string[]).includes(value);
}

export function isJobStatus(value: unknown): value is JobStatus {
  return (
    typeof value === "string" && (STATUSES as readonly string[]).includes(value)
  );
}

export function parseJobInput(body: unknown): Partial<Job> | { error: string } {
  if (!body || typeof body !== "object") {
    return { error: "Request body must be a JSON object" };
  }

  const input = body as Record<string, unknown>;
  const parsed: Partial<Job> = {};

  if (input.id !== undefined) {
    if (typeof input.id !== "string" || !input.id.trim()) {
      return { error: "id must be a non-empty string" };
    }
    parsed.id = input.id.trim();
  }

  const stringFields = [
    "client",
    "equipmentName",
    "poNumber",
    "supervisor",
    "targetDate",
    "delayReason",
    "materialGrade",
    "designSpec",
    "createdAt",
  ] as const;

  for (const field of stringFields) {
    if (input[field] !== undefined) {
      if (typeof input[field] !== "string") {
        return { error: `${field} must be a string` };
      }
      parsed[field] = input[field];
    }
  }

  if (input.stage !== undefined) {
    if (!isJobStage(input.stage)) {
      return { error: "stage is invalid" };
    }
    parsed.stage = input.stage;
  }

  if (input.status !== undefined) {
    if (!isJobStatus(input.status)) {
      return { error: "status is invalid" };
    }
    parsed.status = input.status;
  }

  if (input.quantity !== undefined) {
    if (typeof input.quantity !== "number" || !Number.isFinite(input.quantity)) {
      return { error: "quantity must be a number" };
    }
    parsed.quantity = input.quantity;
  }

  if (input.weightKg !== undefined) {
    if (typeof input.weightKg !== "number" || !Number.isFinite(input.weightKg)) {
      return { error: "weightKg must be a number" };
    }
    parsed.weightKg = input.weightKg;
  }

  if (input.activityLog !== undefined) {
    if (!Array.isArray(input.activityLog)) {
      return { error: "activityLog must be an array" };
    }
    parsed.activityLog = input.activityLog as Job["activityLog"];
  }

  return parsed;
}

export function missingCreateFields(job: Partial<Job>): string[] {
  const required: (keyof Job)[] = [
    "client",
    "equipmentName",
    "poNumber",
    "stage",
    "supervisor",
    "targetDate",
    "status",
    "materialGrade",
    "designSpec",
    "quantity",
    "weightKg",
  ];
  return required.filter((field) => job[field] === undefined || job[field] === "");
}
