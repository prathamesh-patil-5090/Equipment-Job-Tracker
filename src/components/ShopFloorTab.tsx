"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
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
type ViewMode = "table" | "cards";

export function ShopFloorTab({
  jobs,
  onSelectJob,
  onMoveJob,
  onFlagMaterialDelay,
}: ShopFloorTabProps) {
  const [floorFilter, setFloorFilter] = useState<FloorFilter>("active");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [localSearch, setLocalSearch] = useState("");
  const [supervisorFilter, setSupervisorFilter] = useState<string>("ALL");
  const [flaggingJobId, setFlaggingJobId] = useState<string | null>(null);
  const [selectedReason, setSelectedReason] = useState<string>(
    QUICK_DELAY_REASONS[0]
  );
  const [customReason, setCustomReason] = useState<string>("");

  const supervisors = useMemo(
    () => Array.from(new Set(jobs.map((j) => j.supervisor))).sort(),
    [jobs]
  );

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

    if (supervisorFilter !== "ALL") {
      list = list.filter((j) => j.supervisor === supervisorFilter);
    }

    const q = localSearch.trim().toLowerCase();
    if (q) {
      list = list.filter((j) => {
        const hay =
          `${j.id} ${j.equipmentName} ${j.client} ${j.poNumber} ${j.supervisor} ${j.stage} ${j.delayReason}`.toLowerCase();
        return hay.includes(q);
      });
    }

    return [...list].sort((a, b) => {
      const aDispatched = a.stage === "Dispatched" ? 1 : 0;
      const bDispatched = b.stage === "Dispatched" ? 1 : 0;
      if (aDispatched !== bDispatched) return aDispatched - bDispatched;
      const rank = { Delayed: 0, "At Risk": 1, "On Track": 2 };
      const r = rank[a.status] - rank[b.status];
      if (r !== 0) return r;
      return a.targetDate.localeCompare(b.targetDate);
    });
  }, [jobs, floorFilter, supervisorFilter, localSearch]);

  const delayedCount = jobs.filter(
    (j) =>
      j.stage !== "Dispatched" &&
      (j.status === "Delayed" || j.status === "At Risk")
  ).length;
  const activeCount = jobs.filter((j) => j.stage !== "Dispatched").length;

  const hasLocalFilter =
    localSearch.trim().length > 0 || supervisorFilter !== "ALL";

  const clearLocalFilters = () => {
    setLocalSearch("");
    setSupervisorFilter("ALL");
  };

  const openDelayPanel = (jobId: string) => {
    setFlaggingJobId((prev) => (prev === jobId ? null : jobId));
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

  const renderDelayPicker = (jobId: string) => (
    <div className="space-y-2.5 rounded-md border border-red-200 bg-red-50 p-3">
      <div className="flex items-center justify-between gap-2">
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
          const active = selectedReason === reason && !customReason.trim();
          return (
            <button
              key={reason}
              type="button"
              onClick={() => {
                setSelectedReason(reason);
                setCustomReason("");
              }}
              className={`min-h-[34px] rounded-md border px-2.5 text-xs font-medium transition-colors ${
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

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={customReason}
          onChange={(e) => setCustomReason(e.target.value)}
          placeholder="Or type a custom delay reason..."
          aria-label="Custom material delay reason"
          className="h-10 flex-1 rounded-md border border-red-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-400 focus:outline-none"
        />
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => setFlaggingJobId(null)}
            className="h-10 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => confirmDelayFlag(jobId)}
            className="h-10 rounded-md bg-red-700 px-4 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap"
          >
            Confirm Delay Flag
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full space-y-4">
      {/* Toolbar: queue tabs, search, supervisor filter, and Table/Cards toggle */}
      <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Floor Action Queue
            </h2>
            <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
              {visibleJobs.length} shown
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFloorFilter("active")}
                className={`h-8 rounded-md border px-2.5 text-xs font-medium tabular-nums transition-colors ${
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
                className={`h-8 rounded-md border px-2.5 text-xs font-medium tabular-nums transition-colors ${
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
                className={`h-8 rounded-md border px-2.5 text-xs font-medium tabular-nums transition-colors ${
                  floorFilter === "all"
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                All ({jobs.length})
              </button>
            </div>

            {/* Desktop view toggle */}
            <div
              role="group"
              aria-label="Queue layout view"
              className="hidden md:inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5"
            >
              <button
                type="button"
                onClick={() => setViewMode("table")}
                aria-pressed={viewMode === "table"}
                className={`inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium transition-colors ${
                  viewMode === "table"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span>List</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                aria-pressed={viewMode === "cards"}
                className={`inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium transition-colors ${
                  viewMode === "cards"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Cards</span>
              </button>
            </div>
          </div>
        </div>

        {/* Inline search & supervisor filter row */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Filter queue by job ID, equipment, client, PO, or delay reason..."
              aria-label="Filter shop floor queue"
              className="h-9 w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 transition-colors focus:border-slate-400 focus:bg-white focus:outline-none sm:text-sm"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => setLocalSearch("")}
                aria-label="Clear queue search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            value={supervisorFilter}
            onChange={(e) => setSupervisorFilter(e.target.value)}
            aria-label="Filter by supervisor"
            className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-slate-400 focus:outline-none sm:text-sm"
          >
            <option value="ALL">All Supervisors</option>
            {supervisors.map((sup) => (
              <option key={sup} value={sup}>
                {sup}
              </option>
            ))}
          </select>

          {hasLocalFilter && (
            <button
              type="button"
              onClick={clearLocalFilters}
              className="inline-flex h-9 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {visibleJobs.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white px-5 py-12 text-center">
          <p className="text-sm font-medium text-slate-900">
            No jobs in this queue
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Switch filter tabs or clear your search/supervisor filter.
          </p>
          {hasLocalFilter && (
            <button
              type="button"
              onClick={clearLocalFilters}
              className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset queue filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Action Table / List View */}
          {viewMode === "table" && (
            <div className="hidden md:block overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th
                        scope="col"
                        className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap"
                      >
                        Job ID
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                      >
                        Equipment &amp; Client
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap"
                      >
                        Stage Progress
                      </th>
                      <th
                        scope="col"
                        className="hidden lg:table-cell px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap"
                      >
                        Supervisor
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap"
                      >
                        Target Date
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap"
                      >
                        Status
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap"
                      >
                        Floor Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {visibleJobs.map((job) => {
                      const stageIdx = STAGES.indexOf(job.stage);
                      const nextStage =
                        stageIdx < STAGES.length - 1
                          ? STAGES[stageIdx + 1]
                          : null;
                      const pastDue =
                        job.stage !== "Dispatched" &&
                        isTargetPastDue(job.targetDate);
                      const isFlagging = flaggingJobId === job.id;

                      return (
                        <FragmentRow key={job.id}>
                          <tr
                            onClick={() => onSelectJob(job.id)}
                            className={`cursor-pointer transition-colors hover:bg-slate-50 ${
                              isFlagging ? "bg-red-50/40" : ""
                            }`}
                          >
                            <td className="px-4 py-3 align-top font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                              {job.id}
                            </td>
                            <td className="px-4 py-3 align-top min-w-[240px]">
                              <div className="font-medium text-slate-900 leading-snug">
                                {job.equipmentName}
                              </div>
                              <div className="mt-0.5 text-xs text-slate-500">
                                {job.client} ·{" "}
                                <span className="tabular-nums">
                                  {job.poNumber}
                                </span>
                              </div>
                              {job.status !== "On Track" && job.delayReason && (
                                <p
                                  className={`mt-1.5 inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium leading-snug ${
                                    job.status === "Delayed"
                                      ? "border-red-200 bg-red-50 text-red-700"
                                      : "border-amber-200 bg-amber-50 text-amber-800"
                                  }`}
                                >
                                  <AlertTriangle className="h-3 w-3 shrink-0" />
                                  <span>{job.delayReason}</span>
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3 align-top whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <StagePill stage={job.stage} />
                                {nextStage && (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                                    <ArrowRight className="h-3 w-3" />
                                    {nextStage}
                                  </span>
                                )}
                              </div>
                              <div className="mt-1.5 flex items-center gap-2">
                                <div className="grid w-32 grid-cols-6 gap-0.5">
                                  {STAGES.map((stage, idx) => (
                                    <div
                                      key={stage}
                                      className={`h-1 rounded-full ${
                                        idx < stageIdx ||
                                        (job.stage === "Dispatched" &&
                                          idx === STAGES.length - 1)
                                          ? "bg-emerald-600"
                                          : idx === stageIdx
                                            ? "bg-slate-900"
                                            : "bg-slate-200"
                                      }`}
                                    />
                                  ))}
                                </div>
                                <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                                  {stageIdx + 1}/{STAGES.length}
                                </span>
                              </div>
                            </td>
                            <td className="hidden lg:table-cell px-4 py-3 align-top text-slate-600 whitespace-nowrap">
                              {job.supervisor}
                            </td>
                            <td
                              className={`px-4 py-3 align-top tabular-nums whitespace-nowrap ${
                                pastDue
                                  ? "font-medium text-red-700"
                                  : "text-slate-700"
                              }`}
                            >
                              {formatDate(job.targetDate)}
                              {pastDue && (
                                <span className="block text-[10px] font-semibold uppercase tracking-wide text-red-600">
                                  Overdue
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 align-top whitespace-nowrap">
                              <StatusBadge status={job.status} compact />
                            </td>
                            <td
                              className="px-4 py-3 align-top text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {nextStage ? (
                                  <button
                                    type="button"
                                    onClick={() => onMoveJob(job.id, nextStage)}
                                    className="inline-flex h-8 items-center gap-1 rounded-md bg-emerald-700 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                    <span>
                                      {nextStage === "Dispatched"
                                        ? "Dispatch"
                                        : "Complete Stage"}
                                    </span>
                                  </button>
                                ) : (
                                  <span className="inline-flex h-8 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Done
                                  </span>
                                )}

                                <button
                                  type="button"
                                  disabled={!nextStage}
                                  onClick={() => openDelayPanel(job.id)}
                                  className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition-colors disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400 ${
                                    isFlagging
                                      ? "border-red-700 bg-red-700 text-white"
                                      : "border-red-300 bg-white text-red-700 hover:bg-red-50"
                                  }`}
                                >
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                  <span>Flag Delay</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                          {isFlagging && (
                            <tr className="bg-red-50/30">
                              <td colSpan={7} className="px-4 py-3">
                                {renderDelayPicker(job.id)}
                              </td>
                            </tr>
                          )}
                        </FragmentRow>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Mobile Card List (always on < md, or on desktop when Cards view is toggled) */}
          <div
            className={`grid grid-cols-1 gap-3.5 md:grid-cols-2 2xl:grid-cols-3 ${
              viewMode === "table" ? "md:hidden" : ""
            }`}
          >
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
                  className={`flex h-full flex-col rounded-lg border bg-white p-4 ${
                    job.status === "Delayed"
                      ? "border-red-200"
                      : job.status === "At Risk"
                        ? "border-amber-200"
                        : "border-slate-200"
                  }`}
                >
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
                            idx < stageIdx ||
                            (job.stage === "Dispatched" &&
                              idx === STAGES.length - 1)
                              ? "bg-emerald-600"
                              : idx === stageIdx
                                ? "bg-slate-900"
                                : "bg-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                  </div>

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

                  {isFlagging ? (
                    <div className="mt-auto pt-3.5">
                      {renderDelayPicker(job.id)}
                    </div>
                  ) : (
                    <div className="mt-auto grid grid-cols-1 gap-2.5 pt-4 sm:grid-cols-2">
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
        </>
      )}
    </div>
  );
}

function FragmentRow({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
