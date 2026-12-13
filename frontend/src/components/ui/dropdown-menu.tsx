"use client";

import * as React from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

export const DropdownMenu = DropdownMenuPrimitive.Root;
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
export const DropdownMenuGroup = DropdownMenuPrimitive.Group;
export const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup;

export const DropdownMenuContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(
  (
    { className, sideOffset = 6, collisionPadding = 8, align = "end", style, ...props },
    ref
  ) => (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        align={align}
        className={cn(
          "ff-motion-menu z-50 min-w-[184px] overflow-hidden rounded-ff-md border border-ff-border bg-ff-elevated py-1 text-ff-ink focus:outline-none",
          className
        )}
        style={{ boxShadow: "var(--ff-shadow-dropdown)", ...style }}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  )
);

DropdownMenuContent.displayName = "DropdownMenuContent";

export interface DropdownMenuItemProps
  extends React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> {
  destructive?: boolean;
  selected?: boolean;
  leadingIcon?: React.ReactNode;
  shortcut?: string;
}

/** Single Fireflies dropdown action item supporting icons, active checkmark, destructive tint, and shortcut hints. */
export const DropdownMenuItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Item>,
  DropdownMenuItemProps
>(
  (
    {
      className,
      destructive = false,
      selected = false,
      leadingIcon,
      shortcut,
      children,
      ...props
    },
    ref
  ) => (
    <DropdownMenuPrimitive.Item
      ref={ref}
      className={cn(
        "ff-motion-control relative flex cursor-pointer items-center gap-2.5 px-3 py-2 ff-nav-label outline-none select-none",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        destructive
          ? "text-ff-danger data-[highlighted]:bg-ff-danger-tint data-[highlighted]:text-ff-danger"
          : selected
            ? "bg-ff-brand-tint text-ff-brand-ink data-[highlighted]:bg-ff-brand-tint-hover"
            : "text-ff-ink data-[highlighted]:bg-ff-hover data-[highlighted]:text-ff-heading",
        className
      )}
      {...props}
    >
      {leadingIcon ? (
        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">
          {leadingIcon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {selected ? <Check className="h-3.5 w-3.5 shrink-0 text-ff-brand" aria-hidden="true" /> : null}
      {shortcut ? (
        <span className="ml-2 text-[11px] font-medium text-ff-ink-muted" aria-hidden="true">
          {shortcut}
        </span>
      ) : null}
    </DropdownMenuPrimitive.Item>
  )
);

DropdownMenuItem.displayName = "DropdownMenuItem";

export const DropdownMenuCheckboxItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.CheckboxItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.CheckboxItem>
>(({ className, children, checked, ...props }, ref) => (
  <DropdownMenuPrimitive.CheckboxItem
    ref={ref}
    checked={checked}
    className={cn(
      "ff-motion-control relative flex cursor-pointer items-center gap-2.5 px-3 py-2 ff-nav-label text-ff-ink outline-none select-none",
      "data-[highlighted]:bg-ff-hover data-[highlighted]:text-ff-heading data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    {...props}
  >
    <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-ff-xs border border-ff-border-strong bg-ff-surface text-ff-brand">
      <DropdownMenuPrimitive.ItemIndicator>
        <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
      </DropdownMenuPrimitive.ItemIndicator>
    </span>
    <span className="min-w-0 flex-1 truncate">{children}</span>
  </DropdownMenuPrimitive.CheckboxItem>
));

DropdownMenuCheckboxItem.displayName = "DropdownMenuCheckboxItem";

export const DropdownMenuRadioItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.RadioItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioItem>
>(({ className, children, ...props }, ref) => (
  <DropdownMenuPrimitive.RadioItem
    ref={ref}
    className={cn(
      "ff-motion-control relative flex cursor-pointer items-center justify-between gap-2 px-3 py-2 ff-nav-label text-ff-ink outline-none select-none",
      "data-[state=checked]:bg-ff-brand-tint data-[state=checked]:text-ff-brand-hover",
      "data-[highlighted]:bg-ff-hover data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    {...props}
  >
    <span className="min-w-0 flex-1 truncate">{children}</span>
    <DropdownMenuPrimitive.ItemIndicator>
      <Check className="h-3.5 w-3.5 shrink-0 text-ff-brand" aria-hidden="true" />
    </DropdownMenuPrimitive.ItemIndicator>
  </DropdownMenuPrimitive.RadioItem>
));

DropdownMenuRadioItem.displayName = "DropdownMenuRadioItem";

export const DropdownMenuLabel = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Label
    ref={ref}
    className={cn("px-3 py-1.5 ff-meta font-medium text-ff-ink-muted", className)}
    {...props}
  />
));

DropdownMenuLabel.displayName = "DropdownMenuLabel";

export const DropdownMenuSeparator = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Separator
    ref={ref}
    className={cn("my-1 h-px bg-ff-border-subtle", className)}
    {...props}
  />
));

DropdownMenuSeparator.displayName = "DropdownMenuSeparator";
