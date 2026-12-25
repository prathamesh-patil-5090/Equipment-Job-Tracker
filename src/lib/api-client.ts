import {
  AlertLogEntry,
  Job,
  NotificationRule,
} from "@/types/jobs";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // Keep the status message when the body is not JSON.
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export interface BootstrapPayload {
  jobs: Job[];
  rules: NotificationRule[];
  alerts: AlertLogEntry[];
}

export function fetchBootstrap() {
  return requestJson<BootstrapPayload>("/api/bootstrap");
}

export function createJob(job: Job) {
  return requestJson<Job>("/api/jobs", {
    method: "POST",
    body: JSON.stringify(job),
  });
}

export function updateJob(id: string, updates: Partial<Job>) {
  return requestJson<Job>(`/api/jobs/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}

export function createAlert(alert: AlertLogEntry) {
  return requestJson<AlertLogEntry>("/api/alerts", {
    method: "POST",
    body: JSON.stringify(alert),
  });
}

export function updateRule(id: string, updates: Partial<NotificationRule>) {
  return requestJson<NotificationRule>(`/api/rules/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}

export function acknowledgeAlert(id: string) {
  return requestJson<AlertLogEntry>(`/api/alerts/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ acknowledged: true }),
  });
}

export function acknowledgeAllAlerts() {
  return requestJson<{ ok: boolean; modifiedCount: number }>(
    "/api/alerts/acknowledge-all",
    { method: "POST" }
  );
}
