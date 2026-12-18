export const STAGES = [
  "Order Intake",
  "Material Prep",
  "Fabrication",
  "Testing & QA",
  "Ready for Dispatch",
  "Dispatched",
] as const;

export type JobStage = (typeof STAGES)[number];

export const STATUSES = ["On Track", "At Risk", "Delayed"] as const;

export type JobStatus = (typeof STATUSES)[number];

export type TabId = "overview" | "board" | "alerts" | "shop-floor";

export type ActivityType = "status" | "stage" | "alert" | "created" | "note";

export interface ActivityEntry {
  id: string;
  timestamp: string;
  type: ActivityType;
  message: string;
  actor: string;
  recipient?: string;
}

export interface Job {
  id: string;
  client: string;
  equipmentName: string;
  poNumber: string;
  stage: JobStage;
  supervisor: string;
  targetDate: string;
  status: JobStatus;
  delayReason: string;
  materialGrade: string;
  designSpec: string;
  quantity: number;
  weightKg: number;
  createdAt: string;
  activityLog: ActivityEntry[];
}

export type AlertSeverity = "critical" | "warning" | "info";

export interface NotificationRule {
  id: string;
  name: string;
  description: string;
  conditionLabel: string;
  recipient: string;
  channel: string;
  severity: AlertSeverity;
  enabled: boolean;
  triggerCount: number;
}

export interface AlertLogEntry {
  id: string;
  timestamp: string;
  jobId: string;
  equipmentName: string;
  ruleId?: string;
  ruleName: string;
  message: string;
  recipient: string;
  severity: AlertSeverity;
  acknowledged: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: "info" | "success" | "warning" | "error";
}

export const STAGE_RECIPIENTS: Record<JobStage, string> = {
  "Order Intake": "Planning Desk",
  "Material Prep": "Stores Supervisor",
  Fabrication: "Fabrication Lead",
  "Testing & QA": "QA Supervisor",
  "Ready for Dispatch": "Dispatch Coordinator",
  Dispatched: "Logistics Lead",
};

export const STAGE_META: Record<
  JobStage,
  { dotColor: string; shortLabel: string }
> = {
  "Order Intake": { dotColor: "bg-slate-400", shortLabel: "Intake" },
  "Material Prep": { dotColor: "bg-sky-500", shortLabel: "Prep" },
  Fabrication: { dotColor: "bg-indigo-500", shortLabel: "Fab" },
  "Testing & QA": { dotColor: "bg-amber-500", shortLabel: "QA" },
  "Ready for Dispatch": { dotColor: "bg-teal-500", shortLabel: "Ready" },
  Dispatched: { dotColor: "bg-emerald-600", shortLabel: "Done" },
};

export const SUPERVISORS = [
  "V. Nair",
  "S. Patel",
  "A. Kulkarni",
  "M. Verma",
  "P. Joshi",
  "R. Deshmukh",
];

export const QUICK_DELAY_REASONS = [
  "Raw plate delivery delayed",
  "Gasket / fastener shortage",
  "Mill certificate pending",
  "Weld porosity rework",
  "Hydro-test rig hold",
  "Machining queue bottleneck",
];
