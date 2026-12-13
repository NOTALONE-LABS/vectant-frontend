"use client";

import Decimal from "decimal.js";
import { TriangleAlert } from "lucide-react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { Meter } from "@/components/ui/feedback";
import { Chip } from "@/components/ui/primitives";
import { useFormat } from "@/lib/i18n/format";
import type { Money } from "@/lib/money";

/** Spend against the monthly limit. From 90% the bar turns amber and a chip says how much is used. */
export function Spend({ spent, limit }: { spent: Money; limit: Money }) {
  const t = useTranslations("cards");
  const format = useFormat();
  const ratio = new Decimal(limit.amount).isZero() ? 0 : new Decimal(spent.amount).div(limit.amount).toNumber();
  const pct = Math.min(100, Math.round(ratio * 100));
  const near = pct >= 90;
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-3 text-body-small">
        <span className="min-w-0">
          <Amount value={spent} /> <span className="num text-text-muted">{t("ofLimit", { amount: format.money(limit) })}</span>
        </span>
        {near ? (
          <Chip variant="warning" icon={<TriangleAlert strokeWidth={1.5} />}>
            {t("used", { percent: pct })}
          </Chip>
        ) : (
          <span className="num text-text-muted">{pct}%</span>
        )}
      </div>
      <Meter value={pct / 100} tone={near ? "warning" : "accent"} label={t("spentThisMonth")} />
    </div>
  );
}
