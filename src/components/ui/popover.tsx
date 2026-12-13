"use client";

import * as RadixPopover from "@radix-ui/react-popover";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Popover = RadixPopover.Root;
export const PopoverTrigger = RadixPopover.Trigger;
export const PopoverClose = RadixPopover.Close;

export function PopoverContent({ children, className, align = "end", side = "bottom" }: { children: ReactNode; className?: string; align?: "start" | "end" | "center"; side?: "top" | "bottom" | "left" | "right" }) {
  return (
    <RadixPopover.Portal>
      <RadixPopover.Content
        align={align}
        side={side}
        sideOffset={8}
        collisionPadding={8}
        className={cn("z-dropdown animate-pop rounded-lg border border-border bg-surface-raised shadow-md", className)}
      >
        {children}
      </RadixPopover.Content>
    </RadixPopover.Portal>
  );
}
