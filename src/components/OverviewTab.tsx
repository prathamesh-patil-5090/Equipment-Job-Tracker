"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Briefcase,
  ChevronRight,
  FlaskConical,
  Hammer,
  RotateCcw,
} from "lucide-react";
import { formatDate, isTargetPastDue } from "@/lib/format";
import { Job, JobStatus, STAGES } from "@/types/jobs";
import { StagePill, StatusBadge } from "./StatusBadge";

interface OverviewTabProps {
  allJobs: Job[];
  filteredJobs: Job[];
  hasActiveGlobalFilter: boolean;
  onClearGlobalFilters: () => void;
  onSelectJob: (jobId: string) => void;
}

type SortKey =
  | "id"
  | "equipmentName"
  | "client"
  | "poNumber"
  | "stage"
  | "supervisor"
  | "targetDate"
  | "status";

type SortDir = "asc" | "desc";
type KpiFilter = "all" | "active" | "fab" | "testing" | "risk";

const STATUS_RANK: Record<JobStatus, number> = {
  Delayed: 0,
  "At Risk": 1,
  "On Track": 2,
};

function SortHeaderButton({
  label,
  column,
  sortKey,
  sortDir,
  onSort,
  className = "",
}: {
  label: string;
  column: SortKey;
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (key: SortKey) => void;
  className?: string;
}) {
  const active = sortKey === column;
  return (
    <th
      scope="col"
      className={`px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap ${className}`}
    >
      <button
        type="button"
        onClick={() => onSort(column)}
        className={`inline-flex items-center gap-1 rounded py-0.5 transition-colors hover:text-slate-900 ${
          active ? "text-slate-900" : ""
        }`}
      >
        <span>{label}</span>
        {active ? (
          sortDir === "asc" ? (
            <ArrowUp className="h-3.5 w-3.5" />
          ) : (
            <ArrowDown className="h-3.5 w-3.5" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 text-slate-400" />
        )}
      </button>
    </th>
  );
}

export function OverviewTab({
  allJobs,
  filteredJobs,
  hasActiveGlobalFilter,
  onClearGlobalFilters,
  onSelectJob,
}: OverviewTabProps) {
  const [sortKey, setSortKey] = useState<SortKey>("status");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [statusFilter, setStatusFilter] = useState<JobStatus | "ALL">("ALL");
  const [kpiFilter, setKpiFilter] = useState<KpiFilter>("all");

  const kpis = useMemo(() => {
    const active = allJobs.filter((j) => j.stage !== "Dispatched");
    const dispatched = allJobs.length - active.length;
    const inFab = allJobs.filter((j) => j.stage === "Fabrication");
    const fabDelayed = inFab.filter((j) => j.status === "Delayed").length;
    const testing = allJobs.filter((j) => j.stage === "Testing & QA");
    const delayed = active.filter((j) => j.status === "Delayed");
    const atRisk = active.filter((j) => j.status === "At Risk");
    return {
      activeCount: active.length,
      dispatchedCount: dispatched,
      inFabCount: inFab.length,
      fabDelayed,
      testingCount: testing.length,
      riskTotal: delayed.length + atRisk.length,
      delayedCount: delayed.length,
      atRiskCount: atRisk.length,
      delayedJobs: delayed,
    };
  }, [allJobs]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const toggleKpi = (target: KpiFilter) => {
    setKpiFilter((prev) => (prev === target ? "all" : target));
    setStatusFilter("ALL");
  };

  const displayedJobs = useMemo(() => {
    let rows = filteredJobs;

    if (kpiFilter === "active") {
      rows = rows.filter((j) => j.stage !== "Dispatched");
    } else if (kpiFilter === "fab") {
      rows = rows.filter((j) => j.stage === "Fabrication");
    } else if (kpiFilter === "testing") {
      rows = rows.filter((j) => j.stage === "Testing & QA");
    } else if (kpiFilter === "risk") {
      rows = rows.filter(
        (j) =>
          j.stage !== "Dispatched" &&
          (j.status === "Delayed" || j.status === "At Risk")
      );
    }

    if (statusFilter !== "ALL") {
      rows = rows.filter((j) => j.status === statusFilter);
    }

    const sorted = [...rows].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "stage") {
        cmp = STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage);
      } else if (sortKey === "status") {
        // Keep Dispatched orders at the bottom of the actionable default view.
        const aDispatched = a.stage === "Dispatched" ? 1 : 0;
        const bDispatched = b.stage === "Dispatched" ? 1 : 0;
        if (aDispatched !== bDispatched) {
          cmp = aDispatched - bDispatched;
        } else {
          cmp = STATUS_RANK[a.status] - STATUS_RANK[b.status];
          if (cmp === 0) {
            cmp = a.targetDate.localeCompare(b.targetDate);
          }
        }
      } else {
        cmp = a[sortKey].localeCompare(b[sortKey], undefined, {
          numeric: true,
          sensitivity: "base",
        });
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return sorted;
  }, [filteredJobs, kpiFilter, statusFilter, sortKey, sortDir]);

  const hasLocalFilter = statusFilter !== "ALL" || kpiFilter !== "all";
  const hasAnyFilter = hasActiveGlobalFilter || hasLocalFilter;

  const resetAll = () => {
    setStatusFilter("ALL");
    setKpiFilter("all");
    onClearGlobalFilters();
  };

  return (
    <div className="space-y-5">
      {/* 4 KPI Cards */}
      <section
        aria-label="Key operations metrics"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <button
          type="button"
          onClick={() => toggleKpi("active")}
          className={`rounded-lg border bg-white p-4 text-left transition-colors hover:border-slate-300 ${
            kpiFilter === "active"
              ? "border-slate-900 ring-1 ring-slate-900"
              : "border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Active Jobs
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-100 text-slate-700">
              <Briefcase className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
            {kpis.activeCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {allJobs.length} total · {kpis.dispatchedCount} dispatched
          </p>
        </button>

        <button
          type="button"
          onClick={() => toggleKpi("fab")}
          className={`rounded-lg border bg-white p-4 text-left transition-colors hover:border-slate-300 ${
            kpiFilter === "fab"
              ? "border-slate-900 ring-1 ring-slate-900"
              : "border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              In Fabrication
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-indigo-50 text-indigo-700">
              <Hammer className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
            {kpis.inFabCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {kpis.fabDelayed > 0
              ? `${kpis.fabDelayed} delayed on floor`
              : "All units progressing"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => toggleKpi("testing")}
          className={`rounded-lg border bg-white p-4 text-left transition-colors hover:border-slate-300 ${
            kpiFilter === "testing"
              ? "border-slate-900 ring-1 ring-slate-900"
              : "border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Pending Testing
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-amber-50 text-amber-700">
              <FlaskConical className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
            {kpis.testingCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            In Testing &amp; QA stage
          </p>
        </button>

        <button
          type="button"
          onClick={() => toggleKpi("risk")}
          className={`rounded-lg border bg-white p-4 text-left transition-colors hover:border-red-300 ${
            kpiFilter === "risk"
              ? "border-red-600 ring-1 ring-red-600"
              : kpis.delayedCount > 0
                ? "border-red-200"
                : "border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Delayed / At Risk
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-red-50 text-red-700">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <p
            className={`mt-2.5 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${
              kpis.delayedCount > 0 ? "text-red-700" : "text-slate-900"
            }`}
          >
            {kpis.riskTotal}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            <span className="font-medium text-red-700">
              {kpis.delayedCount} Delayed
            </span>{" "}
            ·{" "}
            <span className="font-medium text-amber-700">
              {kpis.atRiskCount} At Risk
            </span>
          </p>
        </button>
      </section>

      {/* Red 'Needs Attention' Alert Banner */}
      {kpis.delayedJobs.length > 0 && (
        <section
          aria-label="Delayed jobs needing attention"
          className="rounded-lg border border-red-200 bg-red-50 p-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-red-900">
                  Needs Attention —{" "}
                  <span className="tabular-nums">
                    {kpis.delayedJobs.length}
                  </span>{" "}
                  {kpis.delayedJobs.length === 1 ? "Delayed Job" : "Delayed Jobs"}
                </h2>
                <span className="text-xs font-medium text-red-700">
                  Select a job to inspect or update status
                </span>
              </div>
              <ul className="mt-2.5 space-y-1.5">
                {kpis.delayedJobs.map((job) => (
                  <li key={job.id}>
                    <button
                      type="button"
                      onClick={() => onSelectJob(job.id)}
                      className="flex w-full items-center justify-between gap-3 rounded-md border border-red-200/80 bg-white px-3 py-2 text-left transition-colors hover:border-red-300 hover:bg-red-50/40"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs sm:text-sm">
                        <span className="font-semibold text-red-800 tabular-nums whitespace-nowrap">
                          {job.id}
                        </span>
                        <span className="font-medium text-slate-900 truncate">
                          {job.equipmentName}
                        </span>
                        <span className="hidden sm:inline text-slate-300">·</span>
                        <span className="text-xs text-slate-600 truncate">
                          {job.delayReason || "No delay reason recorded"}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 text-xs text-red-700">
                        <span className="hidden md:inline font-medium tabular-nums">
                          Due {formatDate(job.targetDate)}
                        </span>
                        <ChevronRight className="h-4 w-4" />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Sortable Jobs Table */}
      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-semibold text-slate-900">Job Orders</h2>
            <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
              {displayedJobs.length} of {allJobs.length}
            </span>
            {kpiFilter !== "all" && (
              <span className="rounded bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-white">
                {kpiFilter === "active"
                  ? "Active only"
                  : kpiFilter === "fab"
                    ? "Fabrication"
                    : kpiFilter === "testing"
                      ? "Testing & QA"
                      : "Delayed & At Risk"}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["ALL", "On Track", "At Risk", "Delayed"] as const).map(
              (status) => {
                const active = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => {
                      setStatusFilter(status);
                      if (kpiFilter === "risk" && status !== "ALL") {
                        setKpiFilter("all");
                      }
                    }}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    {status === "ALL" ? "All Statuses" : status}
                  </button>
                );
              }
            )}

            {hasAnyFilter && (
              <button
                type="button"
                onClick={resetAll}
                className="ml-1 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <SortHeaderButton
                  label="Job ID"
                  column="id"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={handleSort}
                />
                <SortHeaderButton
                  label="Equipment"
                  column="equipmentName"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={handleSort}
                />
                <SortHeaderButton
                  label="Client"
                  column="client"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={handleSort}
                  className="hidden md:table-cell"
                />
                <SortHeaderButton
                  label="PO No."
                  column="poNumber"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={handleSort}
                  className="hidden lg:table-cell"
                />
                <SortHeaderButton
                  label="Stage"
                  column="stage"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={handleSort}
                />
                <SortHeaderButton
                  label="Supervisor"
                  column="supervisor"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={handleSort}
                  className="hidden xl:table-cell"
                />
                <SortHeaderButton
                  label="Target Date"
                  column="targetDate"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={handleSort}
                />
                <SortHeaderButton
                  label="Status"
                  column="status"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={handleSort}
                />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {displayedJobs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <p className="text-sm font-medium text-slate-900">
                      No matching job orders
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Adjust your search query, stage filter, or status filter.
                    </p>
                    {hasAnyFilter && (
                      <button
                        type="button"
                        onClick={resetAll}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Clear all filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                displayedJobs.map((job) => {
                  const pastDue =
                    job.stage !== "Dispatched" &&
                    isTargetPastDue(job.targetDate);
                  return (
                    <tr
                      key={job.id}
                      onClick={() => onSelectJob(job.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectJob(job.id);
                        }
                      }}
                      tabIndex={0}
                      className="cursor-pointer transition-colors hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                    >
                      <td className="px-4 py-3 font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {job.id}
                      </td>
                      <td className="px-4 py-3 min-w-[200px]">
                        <div className="font-medium text-slate-900 leading-snug">
                          {job.equipmentName}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 md:hidden">
                          {job.client} ·{" "}
                          <span className="tabular-nums">{job.poNumber}</span>
                        </div>
                        {job.status !== "On Track" && job.delayReason && (
                          <p
                            className={`mt-0.5 max-w-[280px] truncate text-xs ${
                              job.status === "Delayed"
                                ? "text-red-700"
                                : "text-amber-700"
                            }`}
                            title={job.delayReason}
                          >
                            {job.delayReason}
                          </p>
                        )}
                      </td>
                      <td className="hidden md:table-cell px-4 py-3 text-slate-600 whitespace-nowrap">
                        {job.client}
                      </td>
                      <td className="hidden lg:table-cell px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                        {job.poNumber}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StagePill stage={job.stage} />
                      </td>
                      <td className="hidden xl:table-cell px-4 py-3 text-slate-600 whitespace-nowrap">
                        {job.supervisor}
                      </td>
                      <td
                        className={`px-4 py-3 tabular-nums whitespace-nowrap ${
                          pastDue
                            ? "font-medium text-red-700"
                            : "text-slate-700"
                        }`}
                      >
                        {formatDate(job.targetDate)}
                        {pastDue && (
                          <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-wide text-red-600">
                            Overdue
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={job.status} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
