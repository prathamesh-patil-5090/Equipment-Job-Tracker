"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  Bell,
  Check,
  FilePlus2,
  MessageSquare,
  Send,
  X,
} from "lucide-react";
import { formatDate, formatNumber, formatTimestamp, isTargetPastDue } from "@/lib/format";
import {
  ActivityType,
  Job,
  JobStage,
  JobStatus,
  STAGE_META,
  STAGES,
  STATUSES,
} from "@/types/jobs";
import { StatusBadge } from "./StatusBadge";

interface JobDetailDrawerProps {
  job: Job | null;
  onClose: () => void;
  onMoveJob: (jobId: string, targetStage: JobStage) => void;
  onUpdateStatus: (
    jobId: string,
    status: JobStatus,
    delayReason: string
  ) => void;
  onAddNote: (jobId: string, note: string) => void;
}

const ACTIVITY_STYLE: Record<
  ActivityType,
  { wrap: string; Icon: typeof Bell; label: string }
> = {
  alert: {
    wrap: "bg-red-50 text-red-700 border-red-200",
    Icon: Bell,
    label: "Auto-Alert",
  },
  stage: {
    wrap: "bg-slate-100 text-slate-700 border-slate-200",
    Icon: ArrowRightLeft,
    label: "Stage Change",
  },
  status: {
    wrap: "bg-amber-50 text-amber-800 border-amber-200",
    Icon: AlertTriangle,
    label: "Status Update",
  },
  created: {
    wrap: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Icon: FilePlus2,
    label: "Created",
  },
  note: {
    wrap: "bg-sky-50 text-sky-700 border-sky-200",
    Icon: MessageSquare,
    label: "Floor Note",
  },
};

export function JobDetailDrawer({
  job,
  onClose,
  onMoveJob,
  onUpdateStatus,
  onAddNote,
}: JobDetailDrawerProps) {
  useEffect(() => {
    if (!job) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [job, onClose]);

  if (!job) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-job-title"
    >
      {/* Subtle backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/30 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over panel */}
      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-xl">
        <DrawerContent
          key={job.id}
          job={job}
          onClose={onClose}
          onMoveJob={onMoveJob}
          onUpdateStatus={onUpdateStatus}
          onAddNote={onAddNote}
        />
      </aside>
    </div>
  );
}

function DrawerContent({
  job,
  onClose,
  onMoveJob,
  onUpdateStatus,
  onAddNote,
}: {
  job: Job;
  onClose: () => void;
  onMoveJob: (jobId: string, targetStage: JobStage) => void;
  onUpdateStatus: (
    jobId: string,
    status: JobStatus,
    delayReason: string
  ) => void;
  onAddNote: (jobId: string, note: string) => void;
}) {
  const [draftStatus, setDraftStatus] = useState<JobStatus>(job.status);
  const [draftReason, setDraftReason] = useState<string>(job.delayReason);
  const [noteInput, setNoteInput] = useState<string>("");
  const [statusError, setStatusError] = useState<string>("");

  const currentStageIdx = STAGES.indexOf(job.stage);
  const prevStage = currentStageIdx > 0 ? STAGES[currentStageIdx - 1] : null;
  const nextStage =
    currentStageIdx < STAGES.length - 1 ? STAGES[currentStageIdx + 1] : null;
  const pastDue =
    job.stage !== "Dispatched" && isTargetPastDue(job.targetDate);

  const hasStatusChanged =
    draftStatus !== job.status || draftReason.trim() !== job.delayReason.trim();

  const handleSaveStatus = () => {
    const trimmed = draftReason.trim();
    if (draftStatus !== "On Track" && !trimmed) {
      setStatusError("Add a brief reason when marking a job At Risk or Delayed.");
      return;
    }
    setStatusError("");
    onUpdateStatus(job.id, draftStatus, draftStatus === "On Track" ? "" : trimmed);
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed) return;
    onAddNote(job.id, trimmed);
    setNoteInput("");
  };

  return (
    <>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {job.id}
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-xs text-slate-500 tabular-nums">
              {job.poNumber}
            </span>
            <StatusBadge status={job.status} compact />
          </div>
          <h2
            id="drawer-job-title"
            className="mt-1 text-base font-semibold text-slate-900 leading-snug"
          >
            {job.equipmentName}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">{job.client}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close job details"
          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
        {/* Stage Progress Stepper */}
        <section aria-label="Pipeline stage progress">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Stage Progress
            </h3>
            <span className="text-xs font-medium text-slate-700 tabular-nums">
              Step {currentStageIdx + 1} of {STAGES.length}
            </span>
          </div>

          <div className="grid grid-cols-6 gap-1">
            {STAGES.map((stage, idx) => {
              const isFinalDispatched =
                job.stage === "Dispatched" && idx === STAGES.length - 1;
              const completed = idx < currentStageIdx || isFinalDispatched;
              const current = idx === currentStageIdx && !isFinalDispatched;
              return (
                <button
                  key={stage}
                  type="button"
                  onClick={() => {
                    if (stage !== job.stage) onMoveJob(job.id, stage);
                  }}
                  title={`Move to ${stage}`}
                  className="group flex flex-col items-center gap-1.5 text-center"
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors ${
                      completed
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : current
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-300 bg-white text-slate-500 group-hover:border-slate-500"
                    }`}
                  >
                    {completed ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <span className="tabular-nums">{idx + 1}</span>
                    )}
                  </span>
                  <span
                    className={`text-[10px] leading-tight ${
                      isFinalDispatched
                        ? "font-semibold text-emerald-700"
                        : current
                          ? "font-semibold text-slate-900"
                          : completed
                            ? "font-medium text-slate-700"
                            : "text-slate-400"
                    }`}
                  >
                    {STAGE_META[stage].shortLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
            <button
              type="button"
              disabled={!prevStage}
              onClick={() => prevStage && onMoveJob(job.id, prevStage)}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
            <span className="text-xs font-semibold text-slate-900 truncate">
              {job.stage}
            </span>
            <button
              type="button"
              disabled={!nextStage}
              onClick={() => nextStage && onMoveJob(job.id, nextStage)}
              className="inline-flex items-center gap-1 rounded border border-slate-900 bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40"
            >
              Advance
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        {/* Equipment Details */}
        <section aria-label="Equipment details">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Equipment Details
          </h3>
          <dl className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-sm">
            <div>
              <dt className="text-[11px] font-medium text-slate-500">Client</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{job.client}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500">
                PO Number
              </dt>
              <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                {job.poNumber}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500">
                Supervisor
              </dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {job.supervisor}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500">
                Target Date
              </dt>
              <dd
                className={`mt-0.5 font-medium tabular-nums ${
                  pastDue ? "text-red-700" : "text-slate-900"
                }`}
              >
                {formatDate(job.targetDate)}
                {pastDue && (
                  <span className="ml-1.5 text-[10px] font-semibold uppercase text-red-600">
                    Overdue
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500">
                Material Grade
              </dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {job.materialGrade}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500">
                Qty / Est. Weight
              </dt>
              <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                {job.quantity} unit{job.quantity > 1 ? "s" : ""} ·{" "}
                {formatNumber(job.weightKg)} kg
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[11px] font-medium text-slate-500">
                Design Spec
              </dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {job.designSpec}
              </dd>
            </div>
          </dl>
        </section>

        {/* Live Status Control */}
        <section
          aria-label="Live job status"
          className="rounded-lg border border-slate-200 bg-white p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Live Status
            </h3>
            <StatusBadge status={job.status} compact />
          </div>

          <div className="space-y-2.5">
            <div>
              <label
                htmlFor="drawer-status-select"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Job Status
              </label>
              <select
                id="drawer-status-select"
                value={draftStatus}
                onChange={(e) => {
                  const next = e.target.value as JobStatus;
                  setDraftStatus(next);
                  setStatusError("");
                  if (next === "On Track") {
                    setDraftReason("");
                  }
                }}
                className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {draftStatus !== "On Track" && (
              <div>
                <label
                  htmlFor="drawer-delay-reason"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {draftStatus === "Delayed" ? "Delay Reason" : "Risk Reason"}
                </label>
                <textarea
                  id="drawer-delay-reason"
                  rows={2}
                  value={draftReason}
                  onChange={(e) => {
                    setDraftReason(e.target.value);
                    if (statusError) setStatusError("");
                  }}
                  placeholder="Describe the bottleneck, shortage, or hold..."
                  className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
                />
              </div>
            )}

            {statusError && (
              <p className="text-xs font-medium text-red-700">{statusError}</p>
            )}

            <button
              type="button"
              disabled={!hasStatusChanged}
              onClick={handleSaveStatus}
              className="inline-flex h-9 w-full items-center justify-center rounded-md bg-slate-900 px-3 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:bg-slate-100 disabled:text-slate-400"
            >
              {hasStatusChanged ? "Update Status & Log Entry" : "Status Up to Date"}
            </button>
          </div>
        </section>

        {/* Activity & Automated Alert History */}
        <section aria-label="Automated alert and update history">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Alert &amp; Update History
            </h3>
            <span className="text-xs text-slate-400 tabular-nums">
              {job.activityLog.length} entries
            </span>
          </div>

          <form onSubmit={handleNoteSubmit} className="mb-4 flex gap-2">
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Add shift or inspection note..."
              aria-label="Add note"
              className="h-9 flex-1 rounded-md border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!noteInput.trim()}
              aria-label="Submit note"
              className="inline-flex h-9 items-center gap-1 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
              Post
            </button>
          </form>

          <ol className="relative space-y-3 border-l border-slate-200 ml-3 pl-5">
            {job.activityLog.map((entry) => {
              const style = ACTIVITY_STYLE[entry.type];
              const Icon = style.Icon;
              return (
                <li key={entry.id} className="relative">
                  <span
                    className={`absolute -left-[31px] top-0.5 flex h-6 w-6 items-center justify-center rounded-full border ${style.wrap}`}
                  >
                    <Icon className="h-3 w-3" />
                  </span>
                  <div className="rounded-md border border-slate-200 bg-white p-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-slate-700">
                        {style.label}
                        {entry.recipient ? ` → ${entry.recipient}` : ""}
                      </span>
                      <span className="text-slate-400 tabular-nums">
                        {formatTimestamp(entry.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                      {entry.message}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      By {entry.actor}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </>
  );
}
