"use client";

import {
  BellRing,
  ClipboardCheck,
  Columns3,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Wrench,
} from "lucide-react";
import { TabId } from "@/types/jobs";

interface SidebarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  unacknowledgedCount: number;
  activeJobCount: number;
  delayedCount: number;
}

const NAV_ITEMS: {
  id: TabId;
  label: string;
  mobileLabel: string;
  Icon: typeof LayoutDashboard;
}[] = [
  {
    id: "overview",
    label: "Overview",
    mobileLabel: "Overview",
    Icon: LayoutDashboard,
  },
  {
    id: "board",
    label: "Live Board",
    mobileLabel: "Board",
    Icon: Columns3,
  },
  {
    id: "alerts",
    label: "Alerts & Rules",
    mobileLabel: "Alerts",
    Icon: BellRing,
  },
  {
    id: "shop-floor",
    label: "Shop Floor View",
    mobileLabel: "Floor",
    Icon: ClipboardCheck,
  },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  unacknowledgedCount,
  activeJobCount,
  delayedCount,
}: SidebarProps) {
  return (
    <>
      {/* Desktop slim dark-slate sticky collapsible sidebar */}
      <aside
        className={`hidden md:sticky md:top-0 md:flex md:h-screen md:shrink-0 md:flex-col md:overflow-y-auto bg-slate-900 text-slate-300 border-r border-slate-800 transition-[width] duration-200 ${
          collapsed ? "md:w-16" : "md:w-56"
        }`}
      >
        <div
          className={`flex shrink-0 border-b border-slate-800 ${
            collapsed
              ? "flex-col items-center gap-2 py-3 px-2"
              : "h-16 items-center justify-between gap-2 px-3.5"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              title="Equipment Job Tracker"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-800 border border-slate-700 text-slate-100"
            >
              <Wrench className="h-4 w-4" />
            </div>
            {!collapsed && (
              <span className="text-[13px] font-semibold tracking-tight text-white leading-tight truncate">
                Equipment Job Tracker
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white shrink-0"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav
          aria-label="Primary navigation"
          className="flex-1 px-2 py-4 space-y-1"
        >
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                title={collapsed ? label : undefined}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={`relative flex w-full items-center rounded-md py-2 text-sm font-medium transition-colors ${
                  collapsed ? "justify-center px-2" : "gap-2.5 px-3"
                } ${
                  active
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-white" : "text-slate-400"
                  }`}
                />
                {!collapsed && <span className="truncate">{label}</span>}
                {id === "alerts" &&
                  unacknowledgedCount > 0 &&
                  (collapsed ? (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />
                  ) : (
                    <span className="ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded bg-red-600 px-1.5 text-[11px] font-semibold text-white tabular-nums">
                      {unacknowledgedCount}
                    </span>
                  ))}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-slate-800 px-3 py-3 text-xs">
          {collapsed ? (
            <div
              title={`${activeJobCount} active · ${delayedCount} delayed`}
              className="flex flex-col items-center gap-1"
            >
              <span className="font-semibold text-white tabular-nums text-xs">
                {activeJobCount}
              </span>
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  delayedCount > 0 ? "bg-red-500" : "bg-emerald-500"
                }`}
              />
            </div>
          ) : (
            <>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Pipeline Snapshot
              </p>
              <div className="flex items-center justify-between text-slate-300 py-0.5">
                <span>Active jobs</span>
                <span className="font-semibold text-white tabular-nums">
                  {activeJobCount}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-300 py-0.5">
                <span>Delayed</span>
                <span
                  className={`font-semibold tabular-nums ${
                    delayedCount > 0 ? "text-red-400" : "text-emerald-400"
                  }`}
                >
                  {delayedCount}
                </span>
              </div>
            </>
          )}
        </div>
      </aside>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 flex md:hidden border-t border-slate-800 bg-slate-900 text-slate-400"
      >
        {NAV_ITEMS.map(({ id, mobileLabel, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                active ? "text-white bg-slate-800" : "hover:text-slate-200"
              }`}
            >
              <div className="relative">
                <Icon className="h-4 w-4" />
                {id === "alerts" && unacknowledgedCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white tabular-nums">
                    {unacknowledgedCount}
                  </span>
                )}
              </div>
              <span>{mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
