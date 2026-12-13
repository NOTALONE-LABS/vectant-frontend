"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";
import { RestrictedState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { openMoveFlow } from "@/features/move/store";
import { useAccess } from "@/lib/access";
import { useMe } from "@/lib/api/queries";
import { useAppPathname, useLocalePath } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { id: "activity", path: "/payments" },
  { id: "recipients", path: "/payments/recipients" },
  { id: "approvals", path: "/payments/approvals" },
  { id: "batch", path: "/payments/batch" },
  { id: "scheduled", path: "/payments/scheduled" },
] as const;

/**
 * Payments has one title, one primary action (Send money) and a row of section links.
 * Detail pages (a recipient, a batch) carry their own back link instead.
 */
export function PaymentsShell({ children }: { children: ReactNode }) {
  const t = useTranslations("payments");
  const pathname = useAppPathname();
  const href = useLocalePath();
  const { ready, can } = useAccess();
  const { data: me } = useMe();

  if (ready && !can("payments.view")) return <RestrictedState />;

  const section = SECTIONS.find((s) => s.path === pathname);
  if (!section) return <>{children}</>;

  const waiting = me?.counts.approvalsWaiting ?? 0;
  const visible = SECTIONS.filter((s) => s.id !== "approvals" || can("payments.approve") || can("payments.initiate"));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-h1">{t("title")}</h1>
        {can("payments.initiate") && (
          <Button variant="primary" onClick={() => openMoveFlow({ kind: "send" })}>
            <ArrowUpRight strokeWidth={1.5} />
            {t("send")}
          </Button>
        )}
      </div>
      <nav aria-label={t("sections")} className="-mx-4 flex gap-1 overflow-x-auto border-b border-border px-4 md:mx-0 md:px-0">
        {visible.map((s) => {
          const current = s.id === section.id;
          return (
            <Link
              key={s.id}
              href={href(s.path)}
              aria-current={current ? "page" : undefined}
              className={cn(
                "relative flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 font-medium text-text-muted transition-colors duration-fast hover:text-text",
                "after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-accent after:opacity-0 after:transition-opacity after:duration-base",
                current && "text-text after:opacity-100",
              )}
            >
              {t(`nav.${s.id}`)}
              {s.id === "approvals" && waiting > 0 && <Badge label={t("waitingCount", { count: waiting })}>{waiting}</Badge>}
            </Link>
          );
        })}
      </nav>
      {children}
    </>
  );
}
