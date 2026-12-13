"use client";

import Decimal from "decimal.js";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { ErrorState } from "@/components/shared/states";
import { Card, CardHeader, Skeleton } from "@/components/ui/primitives";
import { useCashflow } from "@/lib/api/queries";
import type { Cashflow, CashflowPeriod } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";

const PERIODS: CashflowPeriod[] = ["30d", "90d", "12m"];

export function CashflowCard() {
  const t = useTranslations("home");
  const [period, setPeriod] = useState<CashflowPeriod>("90d");
  const { data, error, refetch } = useCashflow(period);

  return (
    <Card>
      <CardHeader title={t("inOut")}>
        <div role="group" aria-label={t("period")} className="inline-flex rounded-md border border-border bg-surface p-0.5">
          {PERIODS.map((p) => (
            <button
              key={p}
              aria-pressed={p === period}
              onClick={() => setPeriod(p)}
              className="h-[28px] whitespace-nowrap rounded-[5px] px-[10px] text-body-small font-medium text-text-muted aria-pressed:bg-surface-sunken aria-pressed:text-text"
            >
              {t(`period${p}`)}
            </button>
          ))}
        </div>
      </CardHeader>

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data ? (
        <div className="grid gap-4 px-4 pb-5 md:px-6" aria-busy="true">
          <Skeleton className="h-12 w-[288px] max-w-full" />
          <Skeleton className="aspect-[720/220] w-full" />
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-8 px-4 md:px-6">
            <Total label={t("moneyIn")} color="bg-chart-1">
              <Amount value={data.totalIn} size="md" />
            </Total>
            <Total label={t("moneyOut")} color="bg-chart-7">
              <Amount value={data.totalOut} size="md" />
            </Total>
          </div>
          {data.points.length ? <BarPairChart data={data} /> : <p className="px-4 pb-6 text-body-small text-text-muted md:px-6">{t("noFlow")}</p>}
        </>
      )}
    </Card>
  );
}

function Total({ label, color, children }: { label: string; color: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1">
      <span className="flex items-center gap-2 text-body-small text-text-muted">
        <i className={cn("size-2 rounded-[2px]", color)} aria-hidden="true" />
        {label}
      </span>
      {children}
    </div>
  );
}

const W = 720;
const H = 220;
const LEFT = 44;
const BOTTOM = 28;
const TOP = 16;

/** Paired bars per period. Colours come from the chart tokens, so both themes work. */
function BarPairChart({ data }: { data: Cashflow }) {
  const t = useTranslations("home");
  const format = useFormat();
  const [active, setActive] = useState<number | null>(null);

  const values = data.points.map((p) => ({ in: new Decimal(p.in.amount).toNumber(), out: new Decimal(p.out.amount).toNumber() }));
  const peak = Math.max(1, ...values.flatMap((v) => [v.in, v.out]));
  const step = 10 ** Math.floor(Math.log10(peak));
  const max = Math.ceil(peak / step) * step;
  const plotH = H - BOTTOM - TOP;
  const slot = (W - LEFT) / data.points.length;
  const bar = Math.min(28, slot / 3.2);
  const label = (iso: string) => (data.granularity === "week" ? format.day(iso) : format.month(iso));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={t("chartLabel", { currency: data.totalIn.asset })} className="num block h-auto w-full px-4 pb-5 pt-3 md:px-6">
      {[0, 1, 2, 3, 4].map((g) => {
        const y = TOP + plotH - (plotH * g) / 4 + 0.5;
        return (
          <g key={g}>
            <line x1={LEFT} x2={W} y1={y} y2={y} stroke="var(--color-border)" strokeDasharray={g ? "2 4" : undefined} />
            <text x={LEFT - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--color-text-muted)">
              {g ? format.compact((max * g) / 4) : "0"}
            </text>
          </g>
        );
      })}
      {data.points.map((point, i) => {
        const cx = LEFT + slot * i + slot / 2;
        const hIn = (plotH * values[i].in) / max;
        const hOut = (plotH * values[i].out) / max;
        const isActive = active === i;
        return (
          <g
            key={point.start}
            tabIndex={0}
            role="img"
            aria-label={`${label(point.start)}: ${t("moneyIn")} ${format.money(point.in)}, ${t("moneyOut")} ${format.money(point.out)}`}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            className="outline-none [&:focus-visible>rect:first-child]:stroke-focus-ring"
          >
            <rect x={cx - slot / 2} y={TOP} width={slot} height={plotH} rx="6" fill={isActive ? "var(--color-surface-sunken)" : "transparent"} strokeWidth="2" />
            <rect x={cx - bar - 2} y={TOP + plotH - hIn} width={bar} height={hIn} rx="3" fill="var(--color-chart-1)" />
            <rect x={cx + 2} y={TOP + plotH - hOut} width={bar} height={hOut} rx="3" fill="var(--color-chart-7)" />
            <text x={cx} y={H - 8} textAnchor="middle" fontSize="11" fill={isActive ? "var(--color-text)" : "var(--color-text-muted)"}>
              {label(point.start)}
            </text>
            {isActive && (
              <text x={cx} y={TOP + plotH - Math.max(hIn, hOut) - 6} textAnchor="middle" fontSize="11" fontWeight="550" fill="var(--color-text)">
                {format.compact(values[i].in)} · {format.compact(values[i].out)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
