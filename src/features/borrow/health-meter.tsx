"use client";

import { CircleCheck, OctagonAlert, TriangleAlert } from "lucide-react";
import { useTranslations } from "use-intl";
import { Chip } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { usePercent } from "../earn/shared";
import { healthOf, type Health, type Thresholds } from "./api";

const chip = {
  healthy: { variant: "positive", icon: CircleCheck },
  caution: { variant: "warning", icon: TriangleAlert },
  at_risk: { variant: "negative", icon: OctagonAlert },
} as const;

/** Names the state and the figure: "Caution · 68%". The words carry the meaning; colour supports it. */
export function HealthChip({ health, ltv }: { health: Health; ltv?: number }) {
  const t = useTranslations("borrow.health");
  const pct = usePercent();
  const { variant, icon: Icon } = chip[health];
  return (
    <Chip variant={variant} icon={<Icon strokeWidth={1.5} />}>
      {t(health)}
      {ltv !== undefined && ` · ${pct.whole(ltv)}`}
    </Chip>
  );
}

/**
 * Distance to liquidation: a segmented track (healthy, caution, at risk) on a 0–100% loan-to-value
 * scale, a thumb at the current figure and the liquidation point marked and labelled.
 */
export function HealthMeter({ ltv, thresholds: th, compact }: { ltv: number; thresholds: Thresholds; compact?: boolean }) {
  const t = useTranslations("borrow");
  const pct = usePercent();
  const health = healthOf(ltv, th);
  const at = (ratio: number) => `${Math.max(0, Math.min(1, ratio)) * 100}%`;
  const segments = [
    { from: 0, to: th.cautionLtv, cls: "bg-positive-solid" },
    { from: th.cautionLtv, to: th.atRiskLtv, cls: "bg-warning-solid" },
    { from: th.atRiskLtv, to: th.liquidationLtv, cls: "bg-negative-solid" },
    { from: th.liquidationLtv, to: 1, cls: "bg-negative-solid opacity-40" },
  ];

  return (
    <div className="grid gap-2">
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-body-small text-text-muted">{t("ltvLabel")}</span>
          <HealthChip health={health} ltv={ltv} />
        </div>
      )}
      <div
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(ltv * 100)}
        aria-valuetext={t("meterText", { state: t(`health.${health}`), ltv: pct.whole(ltv), liquidation: pct.whole(th.liquidationLtv) })}
        aria-label={t("ltvLabel")}
        className={cn("relative", compact ? "h-3" : "h-5")}
      >
        <div className={cn("absolute inset-x-0 top-1/2 flex -translate-y-1/2 gap-0.5", compact ? "h-1" : "h-1.5")}>
          {segments.map((s, i) => (
            <i key={i} className={cn("h-full first:rounded-s-full last:rounded-e-full", s.cls, health === "healthy" && i > 0 && "opacity-30", health === "caution" && i > 1 && "opacity-30")} style={{ flex: s.to - s.from }} />
          ))}
        </div>
        <span
          aria-hidden="true"
          className={cn("absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-text shadow-sm transition-[left] duration-base ease-standard", compact ? "size-3" : "size-4")}
          style={{ insetInlineStart: at(ltv) }}
        />
        <span aria-hidden="true" className="absolute -top-0.5 -bottom-0.5 w-0.5 -translate-x-1/2 rounded-full bg-text" style={{ insetInlineStart: at(th.liquidationLtv) }} />
      </div>
      {!compact && (
        <div className="relative h-4 text-caption text-text-muted" aria-hidden="true">
          <span className="num absolute start-0">0%</span>
          <span className="num absolute -translate-x-full whitespace-nowrap pe-1 text-text" style={{ insetInlineStart: `calc(${at(th.liquidationLtv)} + 1px)` }}>
            {t("liquidationAt", { ltv: pct.whole(th.liquidationLtv) })}
          </span>
        </div>
      )}
    </div>
  );
}
