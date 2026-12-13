"use client";

import { useMemo } from "react";
import { useLocale, useTranslations } from "use-intl";
import { formatMoney, moneyParts, type Money, type SignDisplay } from "@/lib/money";
import { intlLocale, type Locale } from "./config";

/** Locale-aware formatters for money, dates and percentages. */
export function useFormat() {
  const locale = intlLocale[useLocale() as Locale];
  const t = useTranslations("common");

  return useMemo(() => {
    const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hour12: false });
    const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });
    const month = new Intl.DateTimeFormat(locale, { month: "short" });
    const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 2 });
    const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 0 });
    const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

    return {
      locale,
      money: (m: Money, sign?: SignDisplay) => formatMoney(m, locale, sign),
      moneyParts: (m: Money, sign?: SignDisplay) => moneyParts(m, locale, sign),
      time: (iso: string) => time.format(new Date(iso)),
      day: (iso: string) => day.format(new Date(iso)),
      month: (iso: string) => month.format(new Date(iso)),
      percent: (ratio: number) => percent.format(ratio),
      /** Axis figures such as "100K". */
      compact: (n: number) => compact.format(n).toLowerCase(),
      /** "Today 09:14", "Yesterday 16:40", then "11 Dec". */
      when: (iso: string) => {
        const date = new Date(iso);
        const days = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86_400_000);
        if (days === 0) return t("today", { time: time.format(date) });
        if (days === 1) return t("yesterday", { time: time.format(date) });
        return day.format(date);
      },
    };
  }, [locale, t]);
}
