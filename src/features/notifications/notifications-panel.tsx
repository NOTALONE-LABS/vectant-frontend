"use client";

import * as RadixPopover from "@radix-ui/react-popover";
import { ArrowDownLeft, Bell, CheckCheck, CircleAlert, CreditCard, FileText, Layers, Send, UserPlus, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useTranslations } from "use-intl";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/page";
import { PopoverContent } from "@/components/ui/popover";
import { RowIcon, Skeleton } from "@/components/ui/primitives";
import { useMarkNotificationsRead, useNotifications } from "@/lib/api/queries";
import type { Notification } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

const ICONS: Record<Notification["type"], { icon: LucideIcon; tone: "neutral" | "warning" | "negative" | "accent" }> = {
  approval: { icon: CheckCheck, tone: "accent" },
  payment_sent: { icon: Send, tone: "neutral" },
  payment_received: { icon: ArrowDownLeft, tone: "neutral" },
  payment_failed: { icon: CircleAlert, tone: "negative" },
  card_declined: { icon: CreditCard, tone: "warning" },
  loan_health: { icon: Layers, tone: "warning" },
  document: { icon: FileText, tone: "warning" },
  member_joined: { icon: UserPlus, tone: "neutral" },
};

/** The bell's panel: newest first, unread marked, each one opens what it's about. */
export function NotificationsPanel({ children }: { children: ReactNode }) {
  const t = useTranslations("notifications");
  const [open, setOpen] = useState(false);
  const { data, error, refetch } = useNotifications();
  const markRead = useMarkNotificationsRead();
  const router = useRouter();
  const href = useLocalePath();
  const format = useFormat();
  const items = data?.items ?? [];
  const unread = items.filter((n) => !n.read);

  const openItem = (n: Notification) => {
    if (!n.read) markRead.mutate([n.id]);
    setOpen(false);
    if (n.href) router.push(href(n.href));
  };

  return (
    <RadixPopover.Root open={open} onOpenChange={setOpen}>
      <RadixPopover.Trigger asChild>{children}</RadixPopover.Trigger>
      <PopoverContent className="flex max-h-[min(560px,calc(100dvh-80px))] w-[min(400px,calc(100vw-16px))] flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 className="text-h3">{t("title")}</h2>
          {unread.length > 0 && (
            <Button size="sm" variant="ghost" loading={markRead.isPending} onClick={() => markRead.mutate(undefined)}>
              {t("markAll")}
            </Button>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {error ? (
            <ErrorState error={error} onRetry={refetch} />
          ) : !data ? (
            <div className="grid gap-3 p-4">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState title={t("emptyTitle")} body={t("emptyBody")} />
          ) : (
            <ul aria-label={t("title")}>
              {items.map((n) => {
                const { icon: Icon, tone } = ICONS[n.type] ?? { icon: Bell, tone: "neutral" as const };
                return (
                  <li key={n.id} className="border-t border-border first:border-t-0">
                    <button onClick={() => openItem(n)} className="flex w-full items-start gap-3 px-4 py-3 text-start transition-colors duration-fast hover:bg-surface-sunken">
                      <RowIcon tone={tone}>
                        <Icon strokeWidth={1.5} />
                      </RowIcon>
                      <span className="grid min-w-0 flex-1 gap-0.5">
                        <span className={cn("block", !n.read && "strong")}>
                          {!n.read && <span className="sr-only">{t("unread")} </span>}
                          {n.title}
                        </span>
                        <span className="block text-body-small text-text-muted">{n.body}</span>
                        <span className="num block text-caption text-text-muted">{format.when(n.at)}</span>
                      </span>
                      {!n.read && <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-accent" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="border-t border-border px-4 py-[10px]">
          <Link href={href("/settings/notifications")} onClick={() => setOpen(false)} className="text-body-small font-medium text-accent-text hover:underline">
            {t("settings")}
          </Link>
        </div>
      </PopoverContent>
    </RadixPopover.Root>
  );
}
