"use client";

import { AlertSeverity, JobStage, JobStatus, STAGE_META } from "@/types/jobs";

const STATUS_STYLES: Record<
  JobStatus,
  { wrap: string; dot: string }
> = {
  "On Track": {
    wrap: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  "At Risk": {
    wrap: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  Delayed: {
    wrap: "bg-red-50 text-red-700 border-red-200",
    dot: "bg-red-500",
  },
};

export function StatusBadge({
  status,
  compact = false,
}: {
  status: JobStatus;
  compact?: boolean;
}) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-medium whitespace-nowrap ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs"
      } ${style.wrap}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${style.dot}`} />
      {status}
    </span>
  );
}

export function StagePill({ stage }: { stage: JobStage }) {
  const meta = STAGE_META[stage];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 whitespace-nowrap">
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${meta.dotColor}`} />
      {stage}
    </span>
  );
}

const SEVERITY_STYLES: Record<
  AlertSeverity,
  { label: string; wrap: string }
> = {
  critical: {
    label: "Critical",
    wrap: "bg-red-50 text-red-700 border-red-200",
  },
  warning: {
    label: "Warning",
    wrap: "bg-amber-50 text-amber-800 border-amber-200",
  },
  info: {
    label: "Info",
    wrap: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  const s = SEVERITY_STYLES[severity];
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide whitespace-nowrap ${s.wrap}`}
    >
      {s.label}
    </span>
  );
}
