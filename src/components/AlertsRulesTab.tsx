"use client";

import { useMemo, useState } from "react";
import { Bell, Check, CheckCheck, ShieldAlert } from "lucide-react";
import { formatTimestamp } from "@/lib/format";
import { AlertLogEntry, AlertSeverity, NotificationRule } from "@/types/jobs";
import { SeverityBadge } from "./StatusBadge";

interface AlertsRulesTabProps {
  rules: NotificationRule[];
  alerts: AlertLogEntry[];
  searchQuery: string;
  onToggleRule: (ruleId: string) => void;
  onAcknowledgeAlert: (alertId: string) => void;
  onAcknowledgeAll: () => void;
  onSelectJob: (jobId: string) => void;
}

export function AlertsRulesTab({
  rules,
  alerts,
  searchQuery,
  onToggleRule,
  onAcknowledgeAlert,
  onAcknowledgeAll,
  onSelectJob,
}: AlertsRulesTabProps) {
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | "ALL">(
    "ALL"
  );

  const enabledCount = rules.filter((r) => r.enabled).length;
  const unreadCount = alerts.filter((a) => !a.acknowledged).length;

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return alerts.filter((alert) => {
      if (severityFilter !== "ALL" && alert.severity !== severityFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${alert.jobId} ${alert.equipmentName} ${alert.ruleName} ${alert.message} ${alert.recipient}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [alerts, severityFilter, searchQuery]);

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Automated Notification Rules */}
      <section className="xl:col-span-5 rounded-lg border border-slate-200 bg-white self-start">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-slate-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Automated Notification Rules
            </h2>
          </div>
          <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
            {enabledCount} of {rules.length} active
          </span>
        </div>

        <ul className="divide-y divide-slate-100">
          {rules.map((rule) => (
            <li key={rule.id} className="px-4 py-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={`text-sm font-medium leading-snug ${
                        rule.enabled ? "text-slate-900" : "text-slate-500"
                      }`}
                    >
                      {rule.name}
                    </h3>
                    <SeverityBadge severity={rule.severity} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                    {rule.description}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                    <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-medium text-slate-600">
                      {rule.conditionLabel}
                    </span>
                    <span>To: {rule.recipient}</span>
                    <span>{rule.channel}</span>
                    <span className="tabular-nums text-slate-400">
                      Triggered {rule.triggerCount}×
                    </span>
                  </div>
                </div>

                {/* Accessible Toggle Switch */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={rule.enabled}
                  aria-label={`Toggle rule: ${rule.name}`}
                  onClick={() => onToggleRule(rule.id)}
                  className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-1 ${
                    rule.enabled
                      ? "border-emerald-600 bg-emerald-600"
                      : "border-slate-300 bg-slate-200"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                      rule.enabled ? "translate-x-5" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Live Triggered Alerts Log */}
      <section className="xl:col-span-7 rounded-lg border border-slate-200 bg-white self-start">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-slate-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Triggered Alerts Log
            </h2>
            <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
              {unreadCount} unreviewed
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["ALL", "critical", "warning", "info"] as const).map((sev) => {
              const active = severityFilter === sev;
              const label =
                sev === "ALL"
                  ? "All"
                  : sev.charAt(0).toUpperCase() + sev.slice(1);
              return (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSeverityFilter(sev)}
                  className={`rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              );
            })}

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onAcknowledgeAll}
                className="ml-1 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all reviewed
              </button>
            )}
          </div>
        </div>

        <ul className="divide-y divide-slate-100">
          {filteredAlerts.length === 0 ? (
            <li className="px-4 py-12 text-center">
              <p className="text-sm font-medium text-slate-900">
                No alerts match this filter
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Move a job on the Live Board or flag a delay to trigger a new
                alert entry.
              </p>
            </li>
          ) : (
            filteredAlerts.map((alert) => (
              <li
                key={alert.id}
                className={`px-4 py-3.5 transition-colors ${
                  alert.acknowledged ? "bg-white" : "bg-slate-50/70"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!alert.acknowledged && (
                        <span
                          className="h-2 w-2 rounded-full bg-red-600 shrink-0"
                          aria-label="Unreviewed"
                        />
                      )}
                      <SeverityBadge severity={alert.severity} />
                      <button
                        type="button"
                        onClick={() => onSelectJob(alert.jobId)}
                        className="text-xs font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 hover:decoration-slate-900 tabular-nums"
                      >
                        {alert.jobId}
                      </button>
                      <span className="text-xs text-slate-500 truncate">
                        {alert.equipmentName}
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm text-slate-800 leading-snug">
                      {alert.message}
                    </p>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      <span>Rule: {alert.ruleName}</span>
                      <span>Sent to: {alert.recipient}</span>
                      <span className="tabular-nums text-slate-400">
                        {formatTimestamp(alert.timestamp)}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {alert.acknowledged ? (
                      <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-400">
                        <Check className="h-3 w-3" />
                        Reviewed
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAcknowledgeAlert(alert.id)}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Acknowledge
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
