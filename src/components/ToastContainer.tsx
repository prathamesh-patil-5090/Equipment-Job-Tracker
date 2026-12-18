"use client";

import { AlertTriangle, Bell, CheckCircle2, Info, X } from "lucide-react";
import { ToastMessage } from "@/types/jobs";

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const VARIANT_STYLES: Record<
  ToastMessage["variant"],
  { border: string; iconBg: string; Icon: typeof CheckCircle2 }
> = {
  success: {
    border: "border-emerald-200",
    iconBg: "bg-emerald-50 text-emerald-600",
    Icon: CheckCircle2,
  },
  info: {
    border: "border-slate-200",
    iconBg: "bg-slate-100 text-slate-700",
    Icon: Bell,
  },
  warning: {
    border: "border-amber-200",
    iconBg: "bg-amber-50 text-amber-600",
    Icon: AlertTriangle,
  },
  error: {
    border: "border-red-200",
    iconBg: "bg-red-50 text-red-600",
    Icon: Info,
  },
};

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 md:bottom-5 md:right-5 pointer-events-none"
    >
      {toasts.map((toast) => {
        const { border, iconBg, Icon } = VARIANT_STYLES[toast.variant];
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-lg border bg-white p-3.5 shadow-lg ${border}`}
          >
            <div
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${iconBg}`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-900 leading-snug">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
