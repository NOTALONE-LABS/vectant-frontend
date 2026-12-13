"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { ChevronLeft, X } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";
import { cn } from "@/lib/utils";
import { IconButton } from "./button";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Shows a Back button in the header. */
  onBack?: () => void;
  size?: "sm" | "flow";
  children: ReactNode;
}

/** A centred dialog from 768 px up and a bottom sheet below that. */
export function Dialog({ open, onOpenChange, title, onBack, size = "sm", children }: DialogProps) {
  const t = useTranslations("common");
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-modal grid animate-fade place-items-end bg-overlay md:place-items-center md:p-6">
          <RadixDialog.Content
            aria-describedby={undefined}
            className={cn(
              "flex max-h-[calc(100%-12px)] w-full animate-sheet flex-col overflow-hidden rounded-t-2xl border-t border-border bg-surface-raised shadow-lg",
              "md:max-h-full md:animate-rise md:rounded-2xl md:border",
              size === "sm" ? "md:max-w-[400px]" : "md:max-w-flow",
            )}
          >
            <span aria-hidden="true" className="mx-auto mt-2 block h-1 w-[36px] rounded-full bg-border-strong md:hidden" />
            <div className="flex items-center gap-2 px-3 pt-3">
              <IconButton aria-label={t("back")} onClick={onBack} className={cn(!onBack && "invisible")} tabIndex={onBack ? 0 : -1}>
                <ChevronLeft strokeWidth={1.5} />
              </IconButton>
              <RadixDialog.Title className="strong flex-1 text-center text-body">{title}</RadixDialog.Title>
              <RadixDialog.Close asChild>
                <IconButton aria-label={t("close")}>
                  <X strokeWidth={1.5} />
                </IconButton>
              </RadixDialog.Close>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom,0px)]">{children}</div>
          </RadixDialog.Content>
        </RadixDialog.Overlay>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
