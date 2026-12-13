"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export type DialogSize = "sm" | "md" | "lg";

const SIZE_CLASSES: Record<DialogSize, string> = {
  sm: "max-w-[440px]",
  md: "max-w-[540px]",
  lg: "max-w-[660px]",
};

export interface DialogContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  size?: DialogSize;
  showCloseButton?: boolean;
  /** Disable Escape / backdrop dismissal while critical saves or deletes are in flight. */
  dismissDisabled?: boolean;
}

/** Accessible Fireflies modal dialog with reference backdrop fade, subtle settle, and focus trap. */
export const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  DialogContentProps
>(
  (
    {
      className,
      size = "md",
      showCloseButton = true,
      dismissDisabled = false,
      onEscapeKeyDown,
      onPointerDownOutside,
      children,
      style,
      ...props
    },
    ref
  ) => (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className="ff-motion-backdrop fixed inset-0 z-50"
        style={{ backgroundColor: "var(--ff-backdrop)" }}
      />
      <DialogPrimitive.Content
        ref={ref}
        onEscapeKeyDown={(event) => {
          if (dismissDisabled) event.preventDefault();
          onEscapeKeyDown?.(event);
        }}
        onPointerDownOutside={(event) => {
          if (dismissDisabled) event.preventDefault();
          onPointerDownOutside?.(event);
        }}
        className={cn(
          "ff-motion-dialog fixed left-1/2 top-1/2 z-50 w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2",
          "rounded-ff-lg border border-ff-border bg-ff-elevated p-5 text-ff-ink focus:outline-none",
          SIZE_CLASSES[size],
          className
        )}
        style={{ boxShadow: "var(--ff-shadow-dialog)", ...style }}
        {...props}
      >
        {children}
        {showCloseButton ? (
          <DialogPrimitive.Close asChild>
            <IconButton
              aria-label="Close dialog"
              variant="ghost"
              size="sm"
              disabled={dismissDisabled}
              className="absolute right-3.5 top-3.5"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </DialogPrimitive.Close>
        ) : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
);

DialogContent.displayName = "DialogContent";

export function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("pr-8", className)} {...props} />;
}

export const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("ff-heading-section text-[16px] text-ff-heading", className)}
    {...props}
  />
));

DialogTitle.displayName = "DialogTitle";

export const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("mt-1.5 ff-body text-ff-ink-secondary", className)}
    {...props}
  />
));

DialogDescription.displayName = "DialogDescription";

export function DialogBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mt-4", className)} {...props} />;
}

export function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("mt-5 flex items-center justify-end gap-2 border-t border-ff-border-subtle pt-4", className)}
      {...props}
    />
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "destructive";
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  children?: React.ReactNode;
}

/** Standardized Fireflies confirmation modal with safe Cancel ordering and destructive `#B73026` support. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "default",
  loading = false,
  onConfirm,
  children,
}: ConfirmDialogProps) {
  const openerRef = React.useRef<HTMLElement | null>(null);
  const wasOpenRef = React.useRef(open);

  React.useEffect(() => {
    const justClosed = wasOpenRef.current && !open;
    wasOpenRef.current = open;

    if (open) return;

    let frameId: number | undefined;
    if (justClosed) {
      const opener = openerRef.current;
      if (opener && opener.isConnected) {
        frameId = requestAnimationFrame(() => {
          if (
            opener.isConnected &&
            (document.activeElement === document.body || document.activeElement === null)
          ) {
            opener.focus();
          }
        });
      }
    } else if (
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
    ) {
      openerRef.current = document.activeElement;
    }

    const handleFocusIn = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement) {
        openerRef.current = event.target;
      }
    };
    document.addEventListener("focusin", handleFocusIn);
    return () => {
      if (frameId !== undefined) cancelAnimationFrame(frameId);
      document.removeEventListener("focusin", handleFocusIn);
    };
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(next) => (!loading ? onOpenChange(next) : undefined)}>
      <DialogContent size="sm" dismissDisabled={loading}>
        <DialogHeader>
          <div className="flex items-start gap-3">
            {variant === "destructive" ? (
              <span
                className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-ff-sm bg-ff-danger-tint text-ff-danger"
                aria-hidden="true"
              >
                <AlertTriangle className="h-4 w-4" />
              </span>
            ) : null}
            <div>
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        {children ? <DialogBody>{children}</DialogBody> : null}
        <DialogFooter>
          <Button
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={variant === "destructive" ? "destructive" : "primary"}
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
