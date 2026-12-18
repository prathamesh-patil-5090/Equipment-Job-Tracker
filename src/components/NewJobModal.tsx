"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  JobStage,
  JobStatus,
  STAGES,
  STATUSES,
  SUPERVISORS,
} from "@/types/jobs";

export interface NewJobPayload {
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
}

interface NewJobModalProps {
  open: boolean;
  nextJobId: string;
  onClose: () => void;
  onCreate: (payload: NewJobPayload) => void;
}

export function NewJobModal({
  open,
  nextJobId,
  onClose,
  onCreate,
}: NewJobModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-job-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-900/35"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col rounded-lg border border-slate-200 bg-white shadow-xl">
        <NewJobForm nextJobId={nextJobId} onClose={onClose} onCreate={onCreate} />
      </div>
    </div>
  );
}

function NewJobForm({
  nextJobId,
  onClose,
  onCreate,
}: {
  nextJobId: string;
  onClose: () => void;
  onCreate: (payload: NewJobPayload) => void;
}) {
  const [equipmentName, setEquipmentName] = useState("");
  const [client, setClient] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [stage, setStage] = useState<JobStage>("Order Intake");
  const [supervisor, setSupervisor] = useState(SUPERVISORS[0]);
  const [targetDate, setTargetDate] = useState("2027-01-22");
  const [status, setStatus] = useState<JobStatus>("On Track");
  const [delayReason, setDelayReason] = useState("");
  const [materialGrade, setMaterialGrade] = useState("SS316L");
  const [designSpec, setDesignSpec] = useState("10 bar @ 150°C");
  const [quantity, setQuantity] = useState("1");
  const [weightKg, setWeightKg] = useState("3500");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!equipmentName.trim() || !client.trim() || !poNumber.trim() || !targetDate) {
      setError("Complete Equipment Name, Client, PO Number, and Target Date.");
      return;
    }
    if (status !== "On Track" && !delayReason.trim()) {
      setError("Provide a reason when creating a job as At Risk or Delayed.");
      return;
    }
    setError("");
    onCreate({
      equipmentName: equipmentName.trim(),
      client: client.trim(),
      poNumber: poNumber.trim().toUpperCase(),
      stage,
      supervisor,
      targetDate,
      status,
      delayReason: status === "On Track" ? "" : delayReason.trim(),
      materialGrade: materialGrade.trim() || "CS / SA-516 Gr 70",
      designSpec: designSpec.trim() || "Standard ASME VIII Div 1",
      quantity: Math.max(1, Number(quantity) || 1),
      weightKg: Math.max(1, Number(weightKg) || 1000),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col max-h-[90vh]">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <h2
            id="new-job-modal-title"
            className="text-base font-semibold text-slate-900"
          >
            New Job Order
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Assigning order ID{" "}
            <span className="font-semibold text-slate-700 tabular-nums">
              {nextJobId}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="overflow-y-auto px-5 py-4 space-y-4">
        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="new-job-equipment"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Equipment Name <span className="text-red-600">*</span>
            </label>
            <input
              id="new-job-equipment"
              type="text"
              value={equipmentName}
              onChange={(e) => setEquipmentName(e.target.value)}
              placeholder="e.g., SS316 Distillation Column (DC-204)"
              autoFocus
              className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-job-client"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Client <span className="text-red-600">*</span>
            </label>
            <input
              id="new-job-client"
              type="text"
              value={client}
              onChange={(e) => setClient(e.target.value)}
              placeholder="e.g., Sahyadri Petrochem"
              className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-job-po"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              PO Number <span className="text-red-600">*</span>
            </label>
            <input
              id="new-job-po"
              type="text"
              value={poNumber}
              onChange={(e) => setPoNumber(e.target.value)}
              placeholder="e.g., PO-88492"
              className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 tabular-nums focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-job-stage"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Initial Stage
            </label>
            <select
              id="new-job-stage"
              value={stage}
              onChange={(e) => setStage(e.target.value as JobStage)}
              className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="new-job-supervisor"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Supervisor
            </label>
            <select
              id="new-job-supervisor"
              value={supervisor}
              onChange={(e) => setSupervisor(e.target.value)}
              className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            >
              {SUPERVISORS.map((sup) => (
                <option key={sup} value={sup}>
                  {sup}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="new-job-target"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Target Date <span className="text-red-600">*</span>
            </label>
            <input
              id="new-job-target"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 tabular-nums focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-job-status"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Status
            </label>
            <select
              id="new-job-status"
              value={status}
              onChange={(e) => {
                const next = e.target.value as JobStatus;
                setStatus(next);
                if (next === "On Track") setDelayReason("");
              }}
              className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {status !== "On Track" && (
            <div className="sm:col-span-2">
              <label
                htmlFor="new-job-delay"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Delay / Risk Reason <span className="text-red-600">*</span>
              </label>
              <input
                id="new-job-delay"
                type="text"
                value={delayReason}
                onChange={(e) => setDelayReason(e.target.value)}
                placeholder="Describe material hold or schedule risk..."
                className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="new-job-material"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Material Grade
            </label>
            <input
              id="new-job-material"
              type="text"
              value={materialGrade}
              onChange={(e) => setMaterialGrade(e.target.value)}
              className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-job-spec"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Design Spec
            </label>
            <input
              id="new-job-spec"
              type="text"
              value={designSpec}
              onChange={(e) => setDesignSpec(e.target.value)}
              className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-job-qty"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Quantity
            </label>
            <input
              id="new-job-qty"
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 tabular-nums focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-job-weight"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Est. Weight (kg)
            </label>
            <input
              id="new-job-weight"
              type="number"
              min={1}
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 tabular-nums focus:border-slate-400 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 rounded-b-lg">
        <button
          type="button"
          onClick={onClose}
          className="h-9 rounded-md border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="h-9 rounded-md bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800"
        >
          Create Job Order
        </button>
      </div>
    </form>
  );
}
