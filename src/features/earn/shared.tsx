"use client";

import { Gauge } from "lucide-react";
import { useMemo } from "react";
import { useTranslations } from "use-intl";
import { Chip } from "@/components/ui/primitives";
import type { Holding } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import type { EarnProduct, Risk } from "./api";

/** Rates with two decimals ("4.32%"), and whole percentages for thresholds ("85%"). */
export function usePercent() {
  const { locale } = useFormat();
  return useMemo(() => {
    const two = new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const whole = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
    return { rate: (ratio: string | number) => two.format(Number(ratio)), whole: (ratio: number) => whole.format(ratio) };
  }, [locale]);
}

/** A cash account by its name; a crypto holding by the wallet it sits in. */
export const holdingTitle = (h: Holding) => (h.kind === "cash" ? h.name : h.place.split(" · ")[0]);

const riskVariant = { low: "neutral", medium: "info", high: "warning" } as const;

export function RiskChip({ risk }: { risk: Risk }) {
  const t = useTranslations("earn.risk");
  return (
    <Chip variant={riskVariant[risk]} icon={<Gauge strokeWidth={1.5} />}>
      {t(risk)}
    </Chip>
  );
}

/** "Variable" or "Fixed": a rate is never shown without its type. */
export function RateTypeChip({ type }: { type: EarnProduct["rateType"] }) {
  const t = useTranslations("earn");
  return <Chip variant={type === "fixed" ? "accent" : "neutral"}>{t(type === "fixed" ? "fixed" : "variable")}</Chip>;
}

/** "Flexible", "90 days". */
export function useTerm() {
  const t = useTranslations("earn");
  return (p: Pick<EarnProduct, "termDays">) => (p.termDays ? t("termDays", { days: p.termDays }) : t("flexible"));
}

/** When the money is back after redeeming: "Same day", "Next working day", "About 3 days". */
export function useNotice() {
  const t = useTranslations("earn");
  return (p: Pick<EarnProduct, "noticeDays">) => (p.noticeDays === 0 ? t("noticeNone") : p.noticeDays === 1 ? t("noticeNextDay") : t("noticeDays", { days: p.noticeDays }));
}
