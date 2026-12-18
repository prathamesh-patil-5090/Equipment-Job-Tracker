"use client";

import { Plus, Search, X } from "lucide-react";
import { JobStage, STAGES, TabId } from "@/types/jobs";

interface HeaderProps {
  activeTab: TabId;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  stageFilter: JobStage | "ALL";
  onStageFilterChange: (stage: JobStage | "ALL") => void;
  onNewJobClick: () => void;
}

const TAB_TITLES: Record<TabId, string> = {
  overview: "Overview",
  board: "Live Board",
  alerts: "Alerts & Rules",
  "shop-floor": "Shop Floor View",
};

export function Header({
  activeTab,
  searchQuery,
  onSearchChange,
  stageFilter,
  onStageFilterChange,
  onNewJobClick,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 md:flex-nowrap md:h-16 md:py-0">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-base font-semibold tracking-tight text-slate-900 truncate sm:text-lg">
            Equipment Job Tracker
          </h1>
          <span className="hidden sm:inline text-slate-300">/</span>
          <span className="hidden sm:inline text-sm font-medium text-slate-500 whitespace-nowrap">
            {TAB_TITLES[activeTab]}
          </span>
        </div>

        <div className="flex w-full items-center gap-2 md:w-auto">
          {/* Search Bar */}
          <div className="relative flex-1 md:w-64 lg:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search ID, equipment, client, PO..."
              aria-label="Search jobs"
              className="h-9 w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-7 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-slate-400 focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Stage Filter */}
          <select
            value={stageFilter}
            onChange={(e) =>
              onStageFilterChange(e.target.value as JobStage | "ALL")
            }
            aria-label="Filter by stage"
            className="h-9 shrink-0 rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-700 transition-colors focus:border-slate-400 focus:outline-none hidden sm:block"
          >
            <option value="ALL">All Stages</option>
            {STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>

          {/* New Job Order button */}
          <button
            type="button"
            onClick={onNewJobClick}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-slate-900 px-3 text-sm font-medium text-white transition-colors hover:bg-slate-800 active:bg-slate-950"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">New Job Order</span>
            <span className="sm:hidden">New Job</span>
          </button>
        </div>

        {/* Stage filter row on tiny mobile screens */}
        <div className="flex w-full items-center gap-2 sm:hidden">
          <select
            value={stageFilter}
            onChange={(e) =>
              onStageFilterChange(e.target.value as JobStage | "ALL")
            }
            aria-label="Filter by stage mobile"
            className="h-9 flex-1 rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-700 focus:border-slate-400 focus:outline-none"
          >
            <option value="ALL">All Stages</option>
            {STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
