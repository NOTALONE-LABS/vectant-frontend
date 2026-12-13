"use client";

import { ArrowRight, Check, CreditCard, Landmark, ShieldCheck, UserPlus, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "use-intl";
import { Meter } from "@/components/ui/feedback";
import { Card, CardHeader, RowIcon } from "@/components/ui/primitives";
import { useChecklist } from "@/features/onboarding/api";
import type { ChecklistKey } from "@/features/onboarding/types";
import { useAccess } from "@/lib/access";
import { useMe } from "@/lib/api/queries";
import type { Permission } from "@/lib/api/types";
import { useLocalePath } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

const ITEMS: Record<ChecklistKey, { icon: LucideIcon; href: (verification: string) => string; permission?: Permission }> = {
  verify: { icon: ShieldCheck, href: (v) => (v === "not_started" ? "/onboarding" : "/onboarding/status") },
  fund: { icon: Landmark, href: () => "/accounts", permission: "accounts.view" },
  invite: { icon: UserPlus, href: () => "/team", permission: "team.manage" },
  card: { icon: CreditCard, href: () => "/cards", permission: "cards.issue" },
};

/** First-run setup: shown until the business is verified and has money, a teammate and a card. */
export function SetupChecklist() {
  const t = useTranslations("home.setup");
  const href = useLocalePath();
  const { can } = useAccess();
  const { data: me } = useMe();
  const { data } = useChecklist();
  if (!data || !me) return null;

  // Steps this person can't take are left out rather than shown locked.
  const items = data.items.filter((i) => !ITEMS[i.key].permission || can(ITEMS[i.key].permission!));
  const done = items.filter((i) => i.done).length;
  if (done === items.length) return null;
  const nextKey = items.find((i) => !i.done)?.key;

  return (
    <Card>
      <CardHeader title={t("title")}>
        <span className="num text-body-small text-text-muted">{t("progress", { done, total: items.length })}</span>
      </CardHeader>
      <div className="px-4 pb-2 md:px-6">
        <Meter value={done / items.length} label={t("progress", { done, total: items.length })} tone="positive" />
      </div>
      <ul className="pb-2">
        {items.map((item) => {
          const Icon = item.done ? Check : ITEMS[item.key].icon;
          return (
            <li key={item.key}>
              <Link
                href={href(ITEMS[item.key].href(me.business.verification))}
                className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors duration-fast ease-standard hover:bg-surface-sunken md:px-6"
              >
                <RowIcon tone={item.done ? "neutral" : item.key === nextKey ? "accent" : "neutral"}>
                  <Icon strokeWidth={1.5} />
                </RowIcon>
                <span className="min-w-0 flex-1">
                  <span className={cn("strong block", item.done && "text-text-muted line-through")}>{t(`items.${item.key}.title`)}</span>
                  <span className="block text-body-small text-text-muted">{item.done ? t("done") : t(`items.${item.key}.detail`)}</span>
                </span>
                {!item.done && <ArrowRight className="size-4 shrink-0 text-text-muted rtl:rotate-180" strokeWidth={1.5} aria-hidden="true" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
