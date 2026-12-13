"use client";

import * as RadixTooltip from "@radix-ui/react-tooltip";
import type { ReactNode } from "react";

export const TooltipProvider = RadixTooltip.Provider;

/** Wraps a control with a tooltip. Pass `disabled` to render the control alone. */
export function Tooltip({ label, side = "right", disabled, children }: { label: string; side?: "right" | "bottom" | "top"; disabled?: boolean; children: ReactNode }) {
  if (disabled) return <>{children}</>;
  return (
    <RadixTooltip.Root>
      <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          side={side}
          sideOffset={8}
          className="z-tooltip animate-pop rounded-sm bg-text px-2 py-1 text-caption text-background shadow-md"
        >
          {label}
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
}
