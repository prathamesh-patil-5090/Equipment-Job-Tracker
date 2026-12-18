"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  User,
  X,
} from "lucide-react";
import { formatDate, isTargetPastDue } from "@/lib/format";
import {
  Job,
  JobStage,
  QUICK_DELAY_REASONS,
  STAGES,
} from "@/types/jobs";
import { StagePill, StatusBadge } from "./StatusBadge";

interface ShopFloorTabProps {
  jobs: Job[];
  onSelectJob: (jobId: string) => void;
  onMoveJob: (jobId: string, nextStage: JobStage) => void;
  onFlagMaterialDelay: (jobId: string, reason: string) => void;
}

type FloorFilter = "active" | "delayed" | "all";

export function ShopFloorTab({
  jobs,
  onSelectJob,
  onMoveJob,
  onFlagMaterialDelay,
}: ShopFloorTabProps) {
  const [floorFilter, setFloorFilter] = useState<FloorFilter>("active");
  const [flaggingJobId, setFlaggingJobId] = useState<string | null>(null);
  const [selectedReason, setSelectedReason] = useState<string>(
    QUICK_DELAY_REASONS[0]
  );
  const [customReason, setCustomReason] = useState<string>("");

  const visibleJobs = useMemo(() => {
    let list = jobs;
    if (floorFilter === "active") {
      list = list.filter((j) => j.stage !== "Dispatched");
    } else if (floorFilter === "delayed") {
      list = list.filter(
        (j) =>
          j.stage !== "Dispatched" &&
          (j.status === "Delayed" || j.status === "At Risk")
      );
    }
    return [...list].sort((a, b) => {
      const rank = { Delayed: 0, "At Risk": 1, "On Track": 2 };
      const r = rank[a.status] - rank[b.status];
      if (r !== 0) return r;
      return a.targetDate.localeCompare(b.targetDate);
    });
  }, [jobs, floorFilter]);

  const delayedCount = jobs.filter(
    (j) =>
      j.stage !== "Dispatched" &&
      (j.status === "Delayed" || j.status === "At Risk")
  ).length;
  const activeCount = jobs.filter((j) => j.stage !== "Dispatched").length;

  const openDelayPanel = (jobId: string) => {
    setFlaggingJobId(jobId);
    setSelectedReason(QUICK_DELAY_REASONS[0]);
    setCustomReason("");
  };

  const confirmDelayFlag = (jobId: string) => {
    const finalReason = customReason.trim() || selectedReason;
    if (!finalReason) return;
    onFlagMaterialDelay(jobId, finalReason);
    setFlaggingJobId(null);
    setCustomReason("");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Compact mobile-first filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Floor Action Queue
          </h2>
          <p className="text-xs text-slate-500">
            Tap to complete stages or flag material holds.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFloorFilter("active")}
            className={`min-h-[36px] rounded-md border px-3 text-xs font-medium tabular-nums transition-colors ${
              floorFilter === "active"
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            Active ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => setFloorFilter("delayed")}
            className={`min-h-[36px] rounded-md border px-3 text-xs font-medium tabular-nums transition-colors ${
              floorFilter === "delayed"
                ? "border-red-700 bg-red-700 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            Flagged ({delayedCount})
          </button>
          <button
            type="button"
            onClick={() => setFloorFilter("all")}
            className={`min-h-[36px] rounded-md border px-3 text-xs font-medium tabular-nums transition-colors ${
              floorFilter === "all"
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            All ({jobs.length})
          </button>
        </div>
      </div>

      {/* Card List */}
      {visibleJobs.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white px-5 py-12 text-center">
          <p className="text-sm font-medium text-slate-900">
            No jobs in this queue
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Switch filter tabs or clear the top search/stage filter.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {visibleJobs.map((job) => {
            const stageIdx = STAGES.indexOf(job.stage);
            const nextStage =
              stageIdx < STAGES.length - 1 ? STAGES[stageIdx + 1] : null;
            const pastDue =
              job.stage !== "Dispatched" && isTargetPastDue(job.targetDate);
            const isFlagging = flaggingJobId === job.id;

            return (
              <article
                key={job.id}
                className={`rounded-lg border bg-white p-4 ${
                  job.status === "Delayed"
                    ? "border-red-200"
                    : job.status === "At Risk"
                      ? "border-amber-200"
                      : "border-slate-200"
                }`}
              >
                {/* Top tap header to open drawer */}
                <button
                  type="button"
                  onClick={() => onSelectJob(job.id)}
                  className="flex w-full items-start justify-between gap-3 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 tabular-nums">
                        {job.id}
                      </span>
                      <StatusBadge status={job.status} />
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-slate-900 leading-snug">
                      {job.equipmentName}
                    </h3>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {job.client} ·{" "}
                      <span className="tabular-nums">{job.poNumber}</span>
                    </p>
                  </div>
                  <span className="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-500">
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </button>

                {/* Stage progress indicator */}
                <div className="mt-3.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StagePill stage={job.stage} />
                      {nextStage && (
                        <>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                          <span className="text-xs font-medium text-slate-600">
                            {nextStage}
                          </span>
                        </>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                      {stageIdx + 1}/{STAGES.length}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-6 gap-1">
                    {STAGES.map((stage, idx) => (
                      <div
                        key={stage}
                        className={`h-1.5 rounded-full ${
                          idx < stageIdx
                            ? "bg-emerald-600"
                            : idx === stageIdx
                              ? "bg-slate-900"
                              : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Metadata */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    {job.supervisor}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 tabular-nums ${
                      pastDue ? "font-semibold text-red-700" : ""
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    Target {formatDate(job.targetDate)}
                    {pastDue ? " (Overdue)" : ""}
                  </span>
                </div>

                {/* Active delay reason banner */}
                {job.status !== "On Track" && job.delayReason && (
                  <div
                    className={`mt-3 flex items-start gap-2 rounded-md border px-3 py-2 text-xs font-medium ${
                      job.status === "Delayed"
                        ? "border-red-200 bg-red-50 text-red-800"
                        : "border-amber-200 bg-amber-50 text-amber-900"
                    }`}
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{job.delayReason}</span>
                  </div>
                )}

                {/* Inline Material Delay Quick Picker */}
                {isFlagging ? (
                  <div className="mt-3.5 space-y-3 rounded-md border border-red-200 bg-red-50 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-red-900">
                        Select Material / Floor Delay Reason
                      </span>
                      <button
                        type="button"
                        onClick={() => setFlaggingJobId(null)}
                        aria-label="Cancel delay flag"
                        className="rounded p-1 text-red-700 hover:bg-red-100"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_DELAY_REASONS.map((reason) => {
                        const active =
                          selectedReason === reason && !customReason.trim();
                        return (
                          <button
                            key={reason}
                            type="button"
                            onClick={() => {
                              setSelectedReason(reason);
                              setCustomReason("");
                            }}
                            className={`min-h-[36px] rounded-md border px-2.5 text-xs font-medium transition-colors ${
                              active
                                ? "border-red-700 bg-red-700 text-white"
                                : "border-red-200 bg-white text-red-800 hover:bg-red-100"
                            }`}
                          >
                            {reason}
                          </button>
                        );
                      })}
                    </div>

                    <input
                      type="text"
                      value={customReason}
                      onChange={(e) => setCustomReason(e.target.value)}
                      placeholder="Or type a custom delay reason..."
                      aria-label="Custom material delay reason"
                      className="h-11 w-full rounded-md border border-red-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-400 focus:outline-none"
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFlaggingJobId(null)}
                        className="min-h-[44px] rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmDelayFlag(job.id)}
                        className="min-h-[44px] rounded-md bg-red-700 px-3 text-sm font-semibold text-white hover:bg-red-800"
                      >
                        Confirm Delay Flag
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Big touch buttons */
                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {nextStage ? (
                      <button
                        type="button"
                        onClick={() => onMoveJob(job.id, nextStage)}
                        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-emerald-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 active:bg-emerald-900"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>
                          {nextStage === "Dispatched"
                            ? "Confirm Dispatched"
                            : "Mark Stage Complete"}
                        </span>
                      </button>
                    ) : (
                      <div className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 text-sm font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Dispatched</span>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={!nextStage}
                      onClick={() => openDelayPanel(job.id)}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md border border-red-300 bg-white px-4 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 active:bg-red-100 disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>Flag Material Delay</span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
