"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useTranslations } from "use-intl";
import { ErrorState } from "@/components/shared/states";
import { Segmented } from "@/components/ui/controls";
import { inputClass } from "@/components/ui/field";
import { Card, Chip, CodeMark, Skeleton } from "@/components/ui/primitives";
import { useLocalePath } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import { useMarkets } from "./api";
import { changeTone, markOf, useLivePrice, useTradeFormat } from "./live";
import { Sparkline } from "./sparkline";
import type { Market, MarketCategory } from "./types";

export const CATEGORIES: MarketCategory[] = ["crypto", "stocks", "bonds", "commodities", "perps"];

/** Every market, by asset class, with a search across names and symbols. */
export function MarketsList() {
  const t = useTranslations("trade");
  const [category, setCategory] = useState<MarketCategory | "all">("all");
  const [search, setSearch] = useState("");
  const markets = useMarkets();

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (markets.data?.items ?? []).filter(
      (m) => (category === "all" || m.category === category) && (!q || m.name.toLowerCase().includes(q) || m.symbol.toLowerCase().includes(q)),
    );
  }, [markets.data, category, search]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
          <Segmented
            label={t("categoryLabel")}
            value={category}
            onChange={setCategory}
            options={[{ value: "all", label: t("categories.all") }, ...CATEGORIES.map((c) => ({ value: c, label: t(`categories.${c}`) }))]}
          />
        </div>
        <label className="relative w-full sm:w-[240px]">
          <span className="sr-only">{t("searchLabel")}</span>
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("searchPlaceholder")} className={cn(inputClass, "h-10 !ps-9")} type="search" />
        </label>
      </div>

      <Card className="overflow-hidden p-0">
        {markets.error ? (
          <ErrorState error={markets.error} onRetry={markets.refetch} />
        ) : !markets.data ? (
          <div className="grid gap-px" aria-busy="true">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-[64px] !rounded-none" />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <p className="px-6 py-12 text-center text-text-muted">{t("noMarkets")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {shown.map((m) => (
              <li key={m.symbol}>
                <MarketRow market={m} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function MarketRow({ market: m }: { market: Market }) {
  const t = useTranslations("trade");
  const href = useLocalePath();
  const f = useTradeFormat();
  const live = useLivePrice(m.symbol, m.price, m.decimals, m.open);
  return (
    <Link
      href={href(`/trade/${m.symbol}`)}
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 transition-colors duration-fast hover:bg-surface-sunken md:grid-cols-[minmax(0,1fr)_96px_140px] md:px-5"
    >
      <span className="flex min-w-0 items-center gap-3">
        <CodeMark code={markOf(m.symbol)} />
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <span className="strong truncate">{m.name}</span>
            {!m.open && <Chip>{t("closed")}</Chip>}
          </span>
          <span className="block truncate text-body-small text-text-muted">
            {m.symbol} · {m.category === "bonds" && m.yield ? t("yieldShort", { yield: f.ratio(m.yield) }) : m.category === "perps" ? t("leverageUpTo", { max: m.maxLeverage ?? 1 }) : t(`categories.${m.category}`)}
          </span>
        </span>
      </span>
      <Sparkline values={m.spark} className="hidden md:block" />
      <span className="grid justify-items-end">
        <span className="num strong">{f.price(live.price ?? m.price, m.decimals)}</span>
        <span className={cn("num text-body-small", changeTone(m.change))}>{f.change(m.change)}</span>
      </span>
    </Link>
  );
}
