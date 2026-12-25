"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  acknowledgeAlert,
  acknowledgeAllAlerts,
  createAlert,
  createJob,
  fetchBootstrap,
  updateJob,
  updateRule,
} from "@/lib/api-client";
import { createEntryId, getNextJobId } from "@/lib/format";
import {
  ActivityEntry,
  AlertLogEntry,
  Job,
  JobStage,
  JobStatus,
  NotificationRule,
  STAGE_RECIPIENTS,
  TabId,
  ToastMessage,
} from "@/types/jobs";
import { AlertsRulesTab } from "./AlertsRulesTab";
import { Header } from "./Header";
import { JobDetailDrawer } from "./JobDetailDrawer";
import { LiveBoardTab } from "./LiveBoardTab";
import { NewJobModal, NewJobPayload } from "./NewJobModal";
import { OverviewTab } from "./OverviewTab";
import { ShopFloorTab } from "./ShopFloorTab";
import { Sidebar } from "./Sidebar";
import { ToastContainer } from "./ToastContainer";

export function JobTrackerApp() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [rules, setRules] = useState<NotificationRule[]>([]);
  const [alerts, setAlerts] = useState<AlertLogEntry[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<JobStage | "ALL">("ALL");
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);

  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  const reloadFromDb = useCallback(async () => {
    const data = await fetchBootstrap();
    setJobs(data.jobs);
    setRules(data.rules);
    setAlerts(data.alerts);
  }, []);

  useEffect(() => {
    let cancelled = false;
    reloadFromDb()
      .then(() => {
        if (!cancelled) setLoadError(null);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(
            error instanceof Error ? error.message : "Failed to load data"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadFromDb]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const t = timersRef.current.get(id);
    if (t) {
      clearTimeout(t);
      timersRef.current.delete(id);
    }
  }, []);

  const pushToast = useCallback(
    (
      title: string,
      description?: string,
      variant: ToastMessage["variant"] = "info"
    ) => {
      const id = createEntryId("toast");
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      const timer = setTimeout(() => {
        dismissToast(id);
      }, 4500);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      if (stageFilter !== "ALL" && job.stage !== stageFilter) return false;
      if (q) {
        const hay =
          `${job.id} ${job.equipmentName} ${job.client} ${job.poNumber} ${job.supervisor} ${job.stage}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [jobs, searchQuery, stageFilter]);

  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) ?? null,
    [jobs, selectedJobId]
  );

  const nextJobId = useMemo(
    () => getNextJobId(jobs.map((j) => j.id)),
    [jobs]
  );

  const unacknowledgedCount = useMemo(
    () => alerts.filter((a) => !a.acknowledged).length,
    [alerts]
  );
  const activeJobCount = useMemo(
    () => jobs.filter((j) => j.stage !== "Dispatched").length,
    [jobs]
  );
  const delayedCount = useMemo(
    () =>
      jobs.filter(
        (j) => j.stage !== "Dispatched" && j.status === "Delayed"
      ).length,
    [jobs]
  );

  const hasActiveGlobalFilter =
    searchQuery.trim().length > 0 || stageFilter !== "ALL";

  const clearGlobalFilters = useCallback(() => {
    setSearchQuery("");
    setStageFilter("ALL");
  }, []);

  const persist = useCallback(
    async (work: () => Promise<unknown>, failTitle: string) => {
      try {
        await work();
      } catch (error) {
        pushToast(
          failTitle,
          error instanceof Error ? error.message : "Could not save to MongoDB",
          "error"
        );
        try {
          await reloadFromDb();
        } catch {
          // Keep the local error toast if reload also fails.
        }
      }
    },
    [pushToast, reloadFromDb]
  );

  const handleMoveJob = useCallback(
    (jobId: string, nextStage: JobStage) => {
      const target = jobs.find((j) => j.id === jobId);
      if (!target || target.stage === nextStage) return;

      const now = new Date().toISOString();
      const recipient = STAGE_RECIPIENTS[nextStage];
      const stageMsg = `Moved from ${target.stage} to ${nextStage}.`;

      let matchedRuleId: string | undefined;
      let ruleName = `Stage handoff — ${nextStage}`;
      let shouldFireRuleAlert = true;
      let severity: AlertLogEntry["severity"] = "info";

      if (nextStage === "Testing & QA") {
        const qaRule = rules.find((r) => r.id === "rule-qa-handoff");
        matchedRuleId = qaRule?.id;
        ruleName = qaRule?.name ?? ruleName;
        shouldFireRuleAlert = qaRule ? qaRule.enabled : true;
      } else if (nextStage === "Dispatched") {
        const dispatchRule = rules.find((r) => r.id === "rule-dispatch-summary");
        matchedRuleId = dispatchRule?.id;
        ruleName = dispatchRule?.name ?? ruleName;
        shouldFireRuleAlert = dispatchRule ? dispatchRule.enabled : true;
      }

      const alertMessage =
        nextStage === "Dispatched"
          ? `Moved to Dispatched — Dispatch summary sent to ${recipient}`
          : `Moved to ${nextStage} — Alert sent to ${recipient}`;

      const newActivities: ActivityEntry[] = [];
      if (shouldFireRuleAlert) {
        newActivities.push({
          id: createEntryId("act"),
          timestamp: now,
          type: "alert",
          message: `${alertMessage}.`,
          actor: "Automation",
          recipient,
        });
      }
      newActivities.push({
        id: createEntryId("act"),
        timestamp: now,
        type: "stage",
        message: shouldFireRuleAlert
          ? stageMsg
          : `${stageMsg} (Automated alert rule currently paused.)`,
        actor: target.supervisor,
      });

      const updatedJob: Job = {
        ...target,
        stage: nextStage,
        status: nextStage === "Dispatched" ? "On Track" : target.status,
        delayReason: nextStage === "Dispatched" ? "" : target.delayReason,
        activityLog: [...newActivities, ...target.activityLog],
      };

      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? updatedJob : j))
      );

      const alertEntry: AlertLogEntry | null = shouldFireRuleAlert
        ? {
            id: createEntryId("alrt"),
            timestamp: now,
            jobId: target.id,
            equipmentName: target.equipmentName,
            ruleId: matchedRuleId,
            ruleName,
            message: alertMessage,
            recipient,
            severity,
            acknowledged: false,
          }
        : null;

      if (shouldFireRuleAlert) {
        if (matchedRuleId) {
          setRules((prev) =>
            prev.map((r) =>
              r.id === matchedRuleId
                ? { ...r, triggerCount: r.triggerCount + 1 }
                : r
            )
          );
        }
        if (alertEntry) {
          setAlerts((prev) => [alertEntry, ...prev]);
        }
        pushToast(
          alertMessage,
          `${target.id} · ${target.equipmentName}`,
          nextStage === "Dispatched" ? "success" : "info"
        );
      } else {
        severity = "info";
        pushToast(
          `Moved to ${nextStage} (Rule paused)`,
          `${target.id} updated without automated alert dispatch`,
          "info"
        );
      }

      void persist(async () => {
        await updateJob(jobId, updatedJob);
        if (alertEntry) {
          await createAlert(alertEntry);
          if (matchedRuleId) {
            const rule = rules.find((r) => r.id === matchedRuleId);
            if (rule) {
              await updateRule(matchedRuleId, {
                triggerCount: rule.triggerCount + 1,
              });
            }
          }
        }
      }, "Could not save stage change");
    },
    [jobs, rules, pushToast, persist]
  );

  const handleUpdateStatus = useCallback(
    (jobId: string, status: JobStatus, delayReason: string) => {
      const target = jobs.find((j) => j.id === jobId);
      if (!target) return;

      const now = new Date().toISOString();
      const statusMsg =
        status === "On Track"
          ? `Status cleared to On Track from ${target.status}.`
          : `Marked ${status}: ${delayReason}`;

      const newActivities: ActivityEntry[] = [];
      let alertEntry: AlertLogEntry | null = null;
      let firedRuleId: string | undefined;

      if (status === "Delayed") {
        const delayRule = rules.find((r) => r.id === "rule-delay-24h");
        if (!delayRule || delayRule.enabled) {
          firedRuleId = delayRule?.id;
          const recipient = delayRule?.recipient ?? "Operations Head";
          newActivities.push({
            id: createEntryId("act"),
            timestamp: now,
            type: "alert",
            message: `Delayed status alert escalated to ${recipient}: ${delayReason}`,
            actor: "Automation",
            recipient,
          });
          alertEntry = {
            id: createEntryId("alrt"),
            timestamp: now,
            jobId: target.id,
            equipmentName: target.equipmentName,
            ruleId: firedRuleId,
            ruleName:
              delayRule?.name ?? "Notify Plant Head if stage delayed > 24 hrs",
            message: `Job marked Delayed in ${target.stage} — ${delayReason}`,
            recipient,
            severity: "critical",
            acknowledged: false,
          };
        }
      } else if (status === "At Risk") {
        const riskRule = rules.find((r) => r.id === "rule-target-48h");
        if (riskRule?.enabled) {
          firedRuleId = riskRule.id;
          newActivities.push({
            id: createEntryId("act"),
            timestamp: now,
            type: "alert",
            message: `Risk advisory sent to ${riskRule.recipient}: ${delayReason}`,
            actor: "Automation",
            recipient: riskRule.recipient,
          });
          alertEntry = {
            id: createEntryId("alrt"),
            timestamp: now,
            jobId: target.id,
            equipmentName: target.equipmentName,
            ruleId: firedRuleId,
            ruleName: riskRule.name,
            message: `Job marked At Risk in ${target.stage} — ${delayReason}`,
            recipient: riskRule.recipient,
            severity: "warning",
            acknowledged: false,
          };
        }
      }

      newActivities.push({
        id: createEntryId("act"),
        timestamp: now,
        type: "status",
        message: statusMsg,
        actor: target.supervisor,
      });

      const updatedJob: Job = {
        ...target,
        status,
        delayReason: status === "On Track" ? "" : delayReason,
        activityLog: [...newActivities, ...target.activityLog],
      };

      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? updatedJob : j))
      );

      if (alertEntry) {
        setAlerts((prev) => [alertEntry, ...prev]);
      }
      if (firedRuleId) {
        setRules((prev) =>
          prev.map((r) =>
            r.id === firedRuleId
              ? { ...r, triggerCount: r.triggerCount + 1 }
              : r
          )
        );
      }

      pushToast(
        `${target.id} marked ${status}`,
        alertEntry
          ? `Alert sent to ${alertEntry.recipient}`
          : status === "On Track"
            ? "Delay hold cleared"
            : delayReason,
        status === "Delayed"
          ? "error"
          : status === "At Risk"
            ? "warning"
            : "success"
      );

      const savedAlert = alertEntry;
      const savedRuleId = firedRuleId;
      void persist(async () => {
        await updateJob(jobId, updatedJob);
        if (savedAlert) await createAlert(savedAlert);
        if (savedRuleId) {
          const rule = rules.find((r) => r.id === savedRuleId);
          if (rule) {
            await updateRule(savedRuleId, {
              triggerCount: rule.triggerCount + 1,
            });
          }
        }
      }, "Could not save status change");
    },
    [jobs, rules, pushToast, persist]
  );

  const handleFlagMaterialDelay = useCallback(
    (jobId: string, reason: string) => {
      const target = jobs.find((j) => j.id === jobId);
      if (!target) return;

      const now = new Date().toISOString();
      const matRule = rules.find((r) => r.id === "rule-material-shortage");
      const shouldAlert = !matRule || matRule.enabled;
      const recipient = matRule?.recipient ?? "Procurement Team";

      const newActivities: ActivityEntry[] = [];
      if (shouldAlert) {
        newActivities.push({
          id: createEntryId("act"),
          timestamp: now,
          type: "alert",
          message: `Material delay flagged — Escalated to ${recipient}: ${reason}`,
          actor: "Automation",
          recipient,
        });
      }
      newActivities.push({
        id: createEntryId("act"),
        timestamp: now,
        type: "status",
        message: `Shop floor flagged material delay: ${reason}`,
        actor: target.supervisor,
      });

      const updatedJob: Job = {
        ...target,
        status: "Delayed",
        delayReason: reason,
        activityLog: [...newActivities, ...target.activityLog],
      };

      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? updatedJob : j))
      );

      const alertEntry: AlertLogEntry | null = shouldAlert
        ? {
            id: createEntryId("alrt"),
            timestamp: now,
            jobId: target.id,
            equipmentName: target.equipmentName,
            ruleId: matRule?.id,
            ruleName:
              matRule?.name ?? "Escalate material shortage flag to Procurement",
            message: `Material delay flagged on floor — ${reason}`,
            recipient,
            severity: "critical",
            acknowledged: false,
          }
        : null;

      if (shouldAlert) {
        if (matRule) {
          setRules((prev) =>
            prev.map((r) =>
              r.id === matRule.id
                ? { ...r, triggerCount: r.triggerCount + 1 }
                : r
            )
          );
        }
        if (alertEntry) {
          setAlerts((prev) => [alertEntry, ...prev]);
        }
      }

      pushToast(
        shouldAlert
          ? `Material delay flagged — Alert sent to ${recipient}`
          : "Material delay flagged (Rule paused)",
        `${target.id} · ${reason}`,
        "error"
      );

      void persist(async () => {
        await updateJob(jobId, updatedJob);
        if (alertEntry) await createAlert(alertEntry);
        if (shouldAlert && matRule) {
          await updateRule(matRule.id, {
            triggerCount: matRule.triggerCount + 1,
          });
        }
      }, "Could not save material delay");
    },
    [jobs, rules, pushToast, persist]
  );

  const handleAddNote = useCallback(
    (jobId: string, note: string) => {
      const target = jobs.find((j) => j.id === jobId);
      if (!target) return;
      const now = new Date().toISOString();
      const entry: ActivityEntry = {
        id: createEntryId("act"),
        timestamp: now,
        type: "note",
        message: note,
        actor: target.supervisor,
      };
      const updatedJob: Job = {
        ...target,
        activityLog: [entry, ...target.activityLog],
      };
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? updatedJob : j))
      );
      pushToast("Floor note added", `${target.id}`, "info");
      void persist(
        () => updateJob(jobId, { activityLog: updatedJob.activityLog }),
        "Could not save floor note"
      );
    },
    [jobs, pushToast, persist]
  );

  const handleCreateJob = useCallback(
    (payload: NewJobPayload) => {
      const id = getNextJobId(jobs.map((j) => j.id));
      const now = new Date().toISOString();
      const recipient = STAGE_RECIPIENTS[payload.stage];

      const activityLog: ActivityEntry[] = [
        {
          id: createEntryId("act"),
          timestamp: now,
          type: "alert",
          message: `New job queued in ${payload.stage} — Notification sent to ${recipient}.`,
          actor: "Automation",
          recipient,
        },
        {
          id: createEntryId("act"),
          timestamp: now,
          type: "created",
          message: `Job order ${id} created for ${payload.client} (${payload.poNumber}).`,
          actor: "Planning Desk",
        },
      ];

      const newJob: Job = {
        id,
        createdAt: now.slice(0, 10),
        activityLog,
        ...payload,
      };

      const alertEntry: AlertLogEntry = {
        id: createEntryId("alrt"),
        timestamp: now,
        jobId: id,
        equipmentName: payload.equipmentName,
        ruleName: `Stage handoff — ${payload.stage}`,
        message: `New job order created in ${payload.stage} — Assigned to ${payload.supervisor}.`,
        recipient,
        severity: payload.status === "Delayed" ? "critical" : "info",
        acknowledged: false,
      };

      setJobs((prev) => [newJob, ...prev]);
      setAlerts((prev) => [alertEntry, ...prev]);

      setIsNewJobOpen(false);
      pushToast(
        `${id} created`,
        `Queued in ${payload.stage} — Alert sent to ${recipient}`,
        "success"
      );

      void persist(async () => {
        await createJob(newJob);
        await createAlert(alertEntry);
      }, "Could not save new job");
    },
    [jobs, pushToast, persist]
  );

  const handleToggleRule = useCallback(
    (ruleId: string) => {
      const rule = rules.find((r) => r.id === ruleId);
      if (!rule) return;
      const nextEnabled = !rule.enabled;
      setRules((prev) =>
        prev.map((r) =>
          r.id === ruleId ? { ...r, enabled: nextEnabled } : r
        )
      );
      pushToast(
        nextEnabled ? "Notification rule enabled" : "Notification rule paused",
        rule.name,
        nextEnabled ? "success" : "info"
      );
      void persist(
        () => updateRule(ruleId, { enabled: nextEnabled }),
        "Could not save rule change"
      );
    },
    [rules, pushToast, persist]
  );

  const handleAcknowledgeAlert = useCallback(
    (alertId: string) => {
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a))
      );
      void persist(
        () => acknowledgeAlert(alertId),
        "Could not acknowledge alert"
      );
    },
    [persist]
  );

  const handleAcknowledgeAll = useCallback(() => {
    setAlerts((prev) => prev.map((a) => ({ ...a, acknowledged: true })));
    pushToast("All alerts marked reviewed", undefined, "success");
    void persist(() => acknowledgeAllAlerts(), "Could not acknowledge alerts");
  }, [pushToast, persist]);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        collapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        unacknowledgedCount={unacknowledgedCount}
        activeJobCount={activeJobCount}
        delayedCount={delayedCount}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          activeTab={activeTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          stageFilter={stageFilter}
          onStageFilterChange={setStageFilter}
          onNewJobClick={() => setIsNewJobOpen(true)}
        />

        <main className="flex-1 p-4 pb-24 sm:p-6 md:pb-8">
          {isLoading && (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
              Loading jobs, rules, and alerts from MongoDB…
            </div>
          )}

          {!isLoading && loadError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-8 text-sm text-rose-800">
              Could not load tracker data: {loadError}
            </div>
          )}

          {!isLoading && !loadError && activeTab === "overview" && (
            <OverviewTab
              allJobs={jobs}
              filteredJobs={filteredJobs}
              hasActiveGlobalFilter={hasActiveGlobalFilter}
              onClearGlobalFilters={clearGlobalFilters}
              onSelectJob={setSelectedJobId}
            />
          )}

          {!isLoading && !loadError && activeTab === "board" && (
            <LiveBoardTab
              jobs={filteredJobs}
              stageFilter={stageFilter}
              hasActiveFilter={hasActiveGlobalFilter}
              onClearFilters={clearGlobalFilters}
              onSelectJob={setSelectedJobId}
              onMoveJob={handleMoveJob}
            />
          )}

          {!isLoading && !loadError && activeTab === "alerts" && (
            <AlertsRulesTab
              rules={rules}
              alerts={alerts}
              searchQuery={searchQuery}
              onToggleRule={handleToggleRule}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              onAcknowledgeAll={handleAcknowledgeAll}
              onSelectJob={setSelectedJobId}
            />
          )}

          {!isLoading && !loadError && activeTab === "shop-floor" && (
            <ShopFloorTab
              jobs={filteredJobs}
              onSelectJob={setSelectedJobId}
              onMoveJob={handleMoveJob}
              onFlagMaterialDelay={handleFlagMaterialDelay}
            />
          )}
        </main>
      </div>

      <JobDetailDrawer
        job={selectedJob}
        onClose={() => setSelectedJobId(null)}
        onMoveJob={handleMoveJob}
        onUpdateStatus={handleUpdateStatus}
        onAddNote={handleAddNote}
      />

      <NewJobModal
        open={isNewJobOpen}
        nextJobId={nextJobId}
        onClose={() => setIsNewJobOpen(false)}
        onCreate={handleCreateJob}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
