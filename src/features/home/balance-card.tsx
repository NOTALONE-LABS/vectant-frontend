"use client";

import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import Decimal from "decimal.js";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { ErrorState } from "@/components/shared/states";
import { Card, Skeleton } from "@/components/ui/primitives";
import { useBalanceSummary } from "@/lib/api/queries";
import { useFormat } from "@/lib/i18n/format";
import { isNegative, isZero } from "@/lib/money";
import { cn } from "@/lib/utils";

const SEGMENTS = [
  { key: "cash", color: "bg-chart-1" },
  { key: "crypto", color: "bg-chart-3" },
  { key: "invested", color: "bg-chart-4" },
] as const;

export function BalanceCard() {
  const t = useTranslations("home");
  const format = useFormat();
  const { data, error, refetch } = useBalanceSummary();

  if (error) {
    return (
      <Card aria-label={t("totalBalance")}>
        <ErrorState error={error} onRetry={refetch} />
      </Card>
    );
  }
  if (!data) {
    return (
      <Card aria-label={t("totalBalance")} aria-busy="true" className="grid gap-6 p-4 md:p-6">
        <div className="grid gap-2">
          <Skeleton className="h-[18px] w-[128px]" />
          <Skeleton className="h-10 w-[256px] md:h-[56px]" />
          <Skeleton className="h-[18px] w-[160px]" />
        </div>
        <Skeleton className="h-2 w-full" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      </Card>
    );
  }

  const down = isNegative(data.monthChange);
  const DeltaIcon = down ? ArrowDownRight : ArrowUpRight;
  const assets = SEGMENTS.map((s) => new Decimal(data.split[s.key].amount));
  const assetTotal = Decimal.sum(...assets);

  return (
    <Card aria-label={t("totalBalance")} className="grid gap-6 p-4 md:p-6">
      <div className="grid gap-1">
        <span className="text-body-small text-text-muted">{t("totalBalanceIn", { currency: data.reportingCurrency })}</span>
        <Amount value={data.total} size="xl" />
        {/* A new business has no change to report yet. */}
        {!isZero(data.monthChange) && (
          <span className={cn("strong num inline-flex items-center gap-0.5 text-body-small", down ? "text-negative" : "text-positive")}>
            <DeltaIcon className="size-[14px]" strokeWidth={1.5} aria-hidden="true" />
            {format.money(data.monthChange, "always")}
            <span className="ms-1 font-normal text-text-muted">{t("thisMonth")}</span>
          </span>
        )}
      </div>

      {/* Borrowed is a liability, so it is not a segment of the bar. */}
      <div className="flex h-2 gap-0.5 rounded-[2px] bg-surface-sunken" aria-hidden="true">
        {!assetTotal.isZero() && SEGMENTS.map((s, i) => (
          <i key={s.key} className={cn("min-w-1 rounded-[2px]", s.color)} style={{ flex: assets[i].div(assetTotal).toNumber() }} />
        ))}
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
        {[...SEGMENTS, { key: "borrowed", color: "bg-chart-7" } as const].map((s) => (
          <div key={s.key} className="grid gap-1">
            <dt className="flex items-center gap-2 text-body-small text-text-muted">
              <i className={cn("size-2 rounded-[2px]", s.color)} aria-hidden="true" />
              {t(s.key)}
            </dt>
            <dd>
              <Amount value={data.split[s.key]} size="md" />
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
