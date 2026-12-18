"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  User,
} from "lucide-react";
import { formatDate, isTargetPastDue } from "@/lib/format";
import { Job, JobStage, STAGE_META, STAGES } from "@/types/jobs";
import { StatusBadge } from "./StatusBadge";

interface LiveBoardTabProps {
  jobs: Job[];
  stageFilter: JobStage | "ALL";
  hasActiveFilter: boolean;
  onClearFilters: () => void;
  onSelectJob: (jobId: string) => void;
  onMoveJob: (jobId: string, nextStage: JobStage) => void;
}

function KanbanCard({
  job,
  prevStage,
  nextStage,
  onSelectJob,
  onMoveJob,
  mobile = false,
}: {
  job: Job;
  prevStage: JobStage | null;
  nextStage: JobStage | null;
  onSelectJob: (jobId: string) => void;
  onMoveJob: (jobId: string, nextStage: JobStage) => void;
  mobile?: boolean;
}) {
  const pastDue = job.stage !== "Dispatched" && isTargetPastDue(job.targetDate);

  return (
    <article
      onClick={() => onSelectJob(job.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelectJob(job.id);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Open details for ${job.id} ${job.equipmentName}`}
      className={`rounded-md border border-slate-200 bg-white transition-colors hover:border-slate-300 focus:border-slate-400 focus:outline-none ${
        mobile ? "p-3.5" : "p-2.5"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span
          className={`font-semibold text-slate-900 tabular-nums ${
            mobile ? "text-xs" : "text-[11px]"
          }`}
        >
          {job.id}
        </span>
        <StatusBadge status={job.status} compact={!mobile} />
      </div>

      <h3
        className={`font-medium text-slate-900 leading-snug ${
          mobile ? "mt-2 text-sm" : "mt-1.5 text-[13px]"
        }`}
      >
        {job.equipmentName}
      </h3>
      <p
        className={`mt-0.5 text-slate-500 ${
          mobile ? "text-xs" : "text-[11px] truncate"
        }`}
        title={job.client}
      >
        {job.client}
        {mobile && (
          <span className="text-slate-400 tabular-nums"> · {job.poNumber}</span>
        )}
      </p>
      {!mobile && (
        <p className="text-[10px] text-slate-400 tabular-nums mt-0.5">
          {job.poNumber}
        </p>
      )}

      {job.status !== "On Track" && job.delayReason && (
        <p
          className={`mt-2 rounded border px-2 py-1.5 leading-snug ${
            mobile ? "text-xs" : "px-1.5 py-1 text-[10px]"
          } ${
            job.status === "Delayed"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          {job.delayReason}
        </p>
      )}

      <div
        className={`mt-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-slate-600 ${
          mobile ? "text-xs" : "mt-2 text-[11px]"
        }`}
      >
        <span className="inline-flex items-center gap-1 min-w-0">
          <User className="h-3 w-3 shrink-0 text-slate-400" />
          <span className="truncate">{job.supervisor}</span>
        </span>
        <span
          className={`inline-flex items-center gap-1 shrink-0 whitespace-nowrap tabular-nums ${
            pastDue ? "font-medium text-red-700" : "text-slate-500"
          }`}
        >
          <Calendar className="h-3 w-3 shrink-0" />
          {formatDate(job.targetDate)
            .replace(", 2026", "")
            .replace(", 2027", " '27")}
        </span>
      </div>

      {/* Move backward / forward controls */}
      <div
        className={`flex items-center justify-between border-t border-slate-100 ${
          mobile ? "mt-3 gap-2 pt-2.5" : "mt-2 gap-1.5 pt-2"
        }`}
      >
        <button
          type="button"
          disabled={!prevStage}
          onClick={(e) => {
            e.stopPropagation();
            if (prevStage) onMoveJob(job.id, prevStage);
          }}
          title={prevStage ? `Move back to ${prevStage}` : "First stage"}
          aria-label={
            prevStage
              ? `Move ${job.id} back to ${prevStage}`
              : `${job.id} is in the first stage`
          }
          className={`inline-flex flex-1 items-center justify-center gap-1 rounded border border-slate-200 bg-slate-50 font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 disabled:border-slate-100 disabled:bg-white disabled:text-slate-300 ${
            mobile ? "min-h-[42px] px-3 text-xs" : "px-1.5 py-1 text-[11px]"
          }`}
        >
          <ArrowLeft className={mobile ? "h-3.5 w-3.5 shrink-0" : "h-3 w-3 shrink-0"} />
          <span>{mobile && prevStage ? STAGE_META[prevStage].shortLabel : "Back"}</span>
        </button>
        <button
          type="button"
          disabled={!nextStage}
          onClick={(e) => {
            e.stopPropagation();
            if (nextStage) onMoveJob(job.id, nextStage);
          }}
          title={nextStage ? `Move forward to ${nextStage}` : "Final stage"}
          aria-label={
            nextStage
              ? `Move ${job.id} forward to ${nextStage}`
              : `${job.id} is in the final stage`
          }
          className={`inline-flex flex-1 items-center justify-center gap-1 rounded border border-slate-900 bg-slate-900 font-medium text-white transition-colors hover:bg-slate-800 disabled:border-slate-100 disabled:bg-slate-100 disabled:text-slate-400 ${
            mobile ? "min-h-[42px] px-3 text-xs" : "px-1.5 py-1 text-[11px]"
          }`}
        >
          <span>{mobile && nextStage ? `To ${STAGE_META[nextStage].shortLabel}` : "Next"}</span>
          <ArrowRight className={mobile ? "h-3.5 w-3.5 shrink-0" : "h-3 w-3 shrink-0"} />
        </button>
      </div>
    </article>
  );
}

export function LiveBoardTab({
  jobs,
  stageFilter,
  hasActiveFilter,
  onClearFilters,
  onSelectJob,
  onMoveJob,
}: LiveBoardTabProps) {
  const [selectedMobileStage, setSelectedMobileStage] =
    useState<JobStage>("Order Intake");
  const tabScrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollArrows = useCallback(() => {
    const el = tabScrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    updateScrollArrows();
    window.addEventListener("resize", updateScrollArrows);
    return () => window.removeEventListener("resize", updateScrollArrows);
  }, [updateScrollArrows, jobs.length]);

  const scrollTabs = (direction: "left" | "right") => {
    const el = tabScrollRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === "right" ? 200 : -200,
      behavior: "smooth",
    });
  };

  const activeMobileStage =
    stageFilter !== "ALL" ? stageFilter : selectedMobileStage;
  const mobileStageIdx = STAGES.indexOf(activeMobileStage);
  const mobilePrevStage = mobileStageIdx > 0 ? STAGES[mobileStageIdx - 1] : null;
  const mobileNextStage =
    mobileStageIdx < STAGES.length - 1 ? STAGES[mobileStageIdx + 1] : null;
  const mobileStageJobs = jobs.filter((j) => j.stage === activeMobileStage);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-sm text-slate-600">
            Move jobs across the 6 pipeline stages using the arrow buttons on
            each card. Automated handoff alerts fire immediately.
          </p>
          <p className="hidden md:block text-xs font-medium text-slate-500 xl:hidden">
            Scroll horizontally to view all 6 stages →
          </p>
        </div>
        {hasActiveFilter && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear filters
          </button>
        )}
      </div>

      {/* Mobile Stage-by-Stage Board (avoids cramped multi-column clipping) */}
      <div className="space-y-3 md:hidden">
        <div className="relative flex items-center gap-1">
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => scrollTabs("left")}
              aria-label="Scroll stages left"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}

          <div
            ref={tabScrollRef}
            onScroll={updateScrollArrows}
            role="tablist"
            aria-label="Pipeline stages"
            className="no-scrollbar flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-0.5"
          >
            {STAGES.map((stage) => {
              const count = jobs.filter((j) => j.stage === stage).length;
              const active = activeMobileStage === stage;
              const meta = STAGE_META[stage];
              return (
                <button
                  key={stage}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedMobileStage(stage)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      active ? "bg-white" : meta.dotColor
                    }`}
                  />
                  <span>{stage}</span>
                  <span
                    className={`inline-flex h-4 min-w-[18px] items-center justify-center rounded px-1 text-[10px] font-semibold tabular-nums ${
                      active
                        ? "bg-slate-700 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {canScrollRight && (
            <button
              type="button"
              onClick={() => scrollTabs("right")}
              aria-label="Scroll stages right"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-100/80">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-3.5 py-2.5 rounded-t-lg">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`h-2 w-2 rounded-full shrink-0 ${STAGE_META[activeMobileStage].dotColor}`}
              />
              <h2 className="text-sm font-semibold text-slate-900 truncate">
                {activeMobileStage}
              </h2>
            </div>
            <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded border border-slate-200 bg-slate-50 px-1.5 text-xs font-semibold text-slate-700 tabular-nums">
              {mobileStageJobs.length}
            </span>
          </div>

          <div className="space-y-2.5 p-2.5">
            {mobileStageJobs.length === 0 ? (
              <div className="flex h-28 items-center justify-center rounded-md border border-dashed border-slate-300 bg-white/60 px-4 text-center text-xs text-slate-400">
                No jobs in {activeMobileStage}
              </div>
            ) : (
              mobileStageJobs.map((job) => (
                <KanbanCard
                  key={job.id}
                  job={job}
                  prevStage={mobilePrevStage}
                  nextStage={mobileNextStage}
                  onSelectJob={onSelectJob}
                  onMoveJob={onMoveJob}
                  mobile
                />
              ))
            )}
          </div>
        </div>
      </div>

      {/* Desktop / Tablet 6-column Kanban board */}
      <div className="board-scroll hidden md:block overflow-x-auto pb-4">
        <div className="grid grid-cols-6 gap-2 min-w-[1060px] xl:min-w-0">
          {STAGES.map((stage, stageIndex) => {
            const stageJobs = jobs.filter((j) => j.stage === stage);
            const prevStage = stageIndex > 0 ? STAGES[stageIndex - 1] : null;
            const nextStage =
              stageIndex < STAGES.length - 1 ? STAGES[stageIndex + 1] : null;
            const meta = STAGE_META[stage];

            return (
              <div
                key={stage}
                className="flex min-w-0 flex-col rounded-lg border border-slate-200 bg-slate-100/80 min-h-[520px]"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between gap-1.5 border-b border-slate-200 bg-white px-2.5 py-2 rounded-t-lg">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${meta.dotColor}`}
                    />
                    <h2
                      className="text-[11px] font-semibold text-slate-900 truncate"
                      title={stage}
                    >
                      {stage}
                    </h2>
                  </div>
                  <span className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded border border-slate-200 bg-slate-50 px-1 text-[11px] font-semibold text-slate-700 tabular-nums">
                    {stageJobs.length}
                  </span>
                </div>

                {/* Cards */}
                <div className="flex-1 space-y-2 p-2">
                  {stageJobs.length === 0 ? (
                    <div className="flex h-24 items-center justify-center rounded-md border border-dashed border-slate-300 bg-white/50 px-2 text-center text-[11px] text-slate-400">
                      No jobs in stage
                    </div>
                  ) : (
                    stageJobs.map((job) => (
                      <KanbanCard
                        key={job.id}
                        job={job}
                        prevStage={prevStage}
                        nextStage={nextStage}
                        onSelectJob={onSelectJob}
                        onMoveJob={onMoveJob}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
