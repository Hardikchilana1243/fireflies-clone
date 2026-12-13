"use client";

import * as React from "react";
import { Toaster as SonnerToaster, toast } from "sonner";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";

/** Global Sonner toast portal styled strictly to Fireflies palette, spacing, and typography. */
export function AppToaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      visibleToasts={4}
      duration={3500}
      closeButton
      gap={8}
      icons={{
        success: <CheckCircle2 className="h-4 w-4 text-ff-success" aria-hidden="true" />,
        error: <AlertCircle className="h-4 w-4 text-ff-danger" aria-hidden="true" />,
        info: <Info className="h-4 w-4 text-ff-brand" aria-hidden="true" />,
        warning: <AlertTriangle className="h-4 w-4 text-ff-warning" aria-hidden="true" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "rounded-ff-md border border-ff-border bg-ff-elevated px-3.5 py-3 text-ff-heading shadow-md font-sans",
          title: "text-[13px] font-medium leading-[1.4] text-ff-heading",
          description: "mt-0.5 text-[12px] leading-[1.4] text-ff-ink-secondary",
          closeButton:
            "border border-ff-border bg-ff-elevated text-ff-ink-muted hover:bg-ff-hover hover:text-ff-heading",
          actionButton:
            "rounded-ff-sm bg-ff-brand px-2.5 py-1 text-[12px] font-medium text-white",
          cancelButton:
            "rounded-ff-sm border border-ff-border-strong bg-ff-elevated px-2.5 py-1 text-[12px] font-medium text-ff-ink",
        },
      }}
    />
  );
}

export interface NotifyOptions {
  description?: string;
  duration?: number;
}

/** Shared imperative notification helpers ready for CRUD/upload/action-item API mutations. */
export const notify = {
  success: (title: string, options?: NotifyOptions) =>
    toast.success(title, options),
  error: (title: string, options?: NotifyOptions) =>
    toast.error(title, { duration: 5000, ...options }),
  info: (title: string, options?: NotifyOptions) =>
    toast.info(title, options),
  warning: (title: string, options?: NotifyOptions) =>
    toast.warning(title, options),
  dismiss: (id?: string | number) => toast.dismiss(id),
};

export { toast };
