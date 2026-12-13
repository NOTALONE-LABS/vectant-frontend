"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { ChevronLeft, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useTranslations } from "use-intl";
import { IconButton } from "@/components/ui/button";
import { Stepper } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";

interface FlowPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** 1-based. Omit to hide the stepper (results, single-step dialogs). */
  step?: number;
  steps?: number;
  /** Shows Back in the header. */
  onBack?: () => void;
  /** Pinned to the bottom, above the safe area. Usually the primary button. */
  footer?: ReactNode;
  /** Changing this replays the step transition. */
  stepKey?: string | number;
  /** Full height on mobile (long flows); otherwise the sheet fits its content. */
  tall?: boolean;
  children: ReactNode;
}

/**
 * The shared panel for every multi-step flow: a 520 px panel over the page on desktop,
 * a bottom sheet on mobile. Focus is trapped inside and returns to the trigger on close.
 */
export function FlowPanel({ open, onOpenChange, title, step, steps, onBack, footer, stepKey, tall = true, children }: FlowPanelProps) {
  const t = useTranslations("common");
  // Remember the previous step to slide the right way (React's "store information from previous renders").
  const [seen, setSeen] = useState({ key: stepKey, step, backwards: false });
  if (seen.key !== stepKey) setSeen({ key: stepKey, step, backwards: step !== undefined && seen.step !== undefined && step < seen.step });
  const backwards = seen.backwards;

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-modal grid animate-fade place-items-end bg-overlay md:place-items-center md:p-6">
          <RadixDialog.Content
            aria-describedby={undefined}
            onOpenAutoFocus={(e) => {
              // Focus the panel itself, not the first button, so screen readers start at the title.
              e.preventDefault();
              (e.currentTarget as HTMLElement).focus();
            }}
            className={cn(
              "flex max-h-[calc(100%-12px)] w-full animate-sheet flex-col overflow-hidden rounded-t-2xl border-t border-border bg-surface-raised shadow-lg outline-none",
              tall && "h-[calc(100%-12px)]",
              "md:h-auto md:max-h-[min(860px,100%)] md:max-w-flow md:animate-rise md:rounded-2xl md:border",
            )}
          >
            <span aria-hidden="true" className="mx-auto mt-2 block h-1 w-[36px] rounded-full bg-border-strong md:hidden" />
            <div className="flex items-center gap-2 px-3 pt-3">
              <IconButton aria-label={t("back")} onClick={onBack} className={cn(!onBack && "invisible")} tabIndex={onBack ? 0 : -1}>
                <ChevronLeft strokeWidth={1.5} />
              </IconButton>
              <RadixDialog.Title className="strong flex-1 truncate text-center text-body">{title}</RadixDialog.Title>
              <RadixDialog.Close asChild>
                <IconButton aria-label={t("close")}>
                  <X strokeWidth={1.5} />
                </IconButton>
              </RadixDialog.Close>
            </div>
            {step !== undefined && steps !== undefined && (
              <div className="px-6 pt-3">
                <Stepper step={step} total={steps} label={t("stepOf", { step, total: steps })} />
              </div>
            )}
            <div
              key={stepKey}
              className={cn("grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] content-start gap-5 overflow-y-auto p-6", stepKey !== undefined && (backwards ? "animate-step-back" : "animate-step-in"))}
            >
              {children}
            </div>
            {footer && <div className="flex gap-3 border-t border-border px-6 pb-[calc(var(--space-6)+env(safe-area-inset-bottom,0px))] pt-4 [&>*]:flex-1">{footer}</div>}
          </RadixDialog.Content>
        </RadixDialog.Overlay>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
