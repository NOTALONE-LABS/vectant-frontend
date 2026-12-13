"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { ErrorState, NotFoundState, RestrictedState } from "@/components/shared/states";
import { Segmented } from "@/components/ui/controls";
import { KeyValues } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page";
import { Card, Chip, CodeMark, Skeleton } from "@/components/ui/primitives";
import { useAccess } from "@/lib/access";
import { ApiError } from "@/lib/api/client";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import { useCandles, useMarket, usePortfolio } from "./api";
import { changeTone, markOf, useLivePrice, useTradeFormat } from "./live";
import { OrderBook } from "./order-book";
import { OrderTicket } from "./order-ticket";
import { OrdersList } from "./orders-list";
import { PerpRow } from "./portfolio";
import { PriceChart } from "./price-chart";
import type { CandleRange, MarketDetail } from "./types";

const RANGES: CandleRange[] = ["1D", "1W", "1M", "1Y"];

/** One market: live price, chart, facts and the order ticket. Simple and Pro views share the page. */
export function MarketPage() {
  const params = useParams<{ symbol: string }>();
  const symbol = decodeURIComponent(params.symbol ?? "").toUpperCase();
  const t = useTranslations("trade");
  const { ready, can } = useAccess();
  const market = useMarket(symbol);

  if (ready && !can("trade.view")) {
    return (
      <>
        <PageHeader title={t("title")} back={{ href: "/trade", label: t("title") }} />
        <Card><RestrictedState /></Card>
      </>
    );
  }
  if (market.error) {
    return (
      <>
        <PageHeader title={symbol} back={{ href: "/trade", label: t("title") }} />
        <Card>{market.error instanceof ApiError && market.error.status === 404 ? <NotFoundState /> : <ErrorState error={market.error} onRetry={market.refetch} />}</Card>
      </>
    );
  }
  if (!market.data) return <MarketSkeleton />;
  return <MarketView market={market.data} />;
}

export function MarketSkeleton() {
  return (
    <div className="grid gap-5" aria-busy="true">
      <Skeleton className="h-[64px] w-[280px]" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-[420px] !rounded-xl" />
        <Skeleton className="h-[480px] !rounded-xl" />
      </div>
    </div>
  );
}

function MarketView({ market: m }: { market: MarketDetail }) {
  const t = useTranslations("trade");
  const f = useTradeFormat();
  const { day, time } = useFormat();
  const { can } = useAccess();
  const router = useRouter();
  const href = useLocalePath();
  const [view, setView] = useState<"simple" | "pro">("simple");
  const [range, setRange] = useState<CandleRange>("1D");
  const candles = useCandles(m.symbol, range);
  const portfolio = usePortfolio();
  const live = useLivePrice(m.symbol, m.price, m.decimals, m.open);
  const price = live.price ?? m.price;
  const held = portfolio.data?.positions.find((p) => p.symbol === m.symbol);
  const perps = portfolio.data?.perps.filter((p) => p.symbol === m.symbol) ?? [];

  const facts = [
    { label: t("high24"), value: <span className="num">{f.price(m.high, m.decimals)}</span> },
    { label: t("low24"), value: <span className="num">{f.price(m.low, m.decimals)}</span> },
    { label: t("volume24"), value: <span className="num">{f.compactUsd(m.volume)}</span> },
    ...(m.yield ? [{ label: t("yieldLabel"), value: <span className="num">{f.ratio(m.yield)}</span> }] : []),
    ...(m.fundingRate ? [{ label: t("funding"), value: <span className="num">{f.ratio(m.fundingRate, 4)}</span> }] : []),
    ...(m.maxLeverage ? [{ label: t("maxLeverage"), value: <span className="num">{m.maxLeverage}×</span> }] : []),
    { label: t("hours"), value: m.hours },
  ];

  return (
    <>
      <PageHeader
        back={{ href: "/trade", label: t("title") }}
        title={
          <span className="flex items-center gap-3">
            <CodeMark code={markOf(m.symbol)} />
            <span>{m.name}</span>
          </span>
        }
        meta={m.open ? <Chip variant="positive">{t("open")}</Chip> : <Chip>{t("closed")}</Chip>}
        actions={
          <Segmented label={t("viewLabel")} value={view} onChange={setView} options={[{ value: "simple", label: t("view.simple") }, { value: "pro", label: t("view.pro") }]} />
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 md:gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:gap-6">
          <Card className="grid gap-4 p-5 md:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="grid gap-0.5">
                <span className="text-body-small text-text-muted">{m.symbol} · {m.venue}</span>
                <span
                  className={cn(
                    "num text-numeric-lg transition-colors duration-slow",
                    live.direction === "up" && "text-positive",
                    live.direction === "down" && "text-negative",
                  )}
                  aria-live="off"
                >
                  {f.price(price, m.decimals)}
                </span>
                <span className={cn("num text-body-small", changeTone(m.change))}>
                  {f.change(m.change)} <span className="text-text-muted">{t("past24")}</span>
                </span>
              </div>
              <Segmented label={t("rangeLabel")} value={range} onChange={setRange} options={RANGES.map((r) => ({ value: r, label: t(`range.${r}`) }))} />
            </div>
            {!m.open && m.nextOpenAt && (
              <p className="text-body-small text-text-muted">{t("closedLine", { day: day(m.nextOpenAt), time: time(m.nextOpenAt) })}</p>
            )}
            {candles.data ? (
              <PriceChart
                candles={candles.data.items}
                kind={view === "pro" ? "candles" : "area"}
                livePrice={m.open ? price : undefined}
                decimals={m.decimals}
                intraday={range === "1D" || range === "1W"}
                height={view === "pro" ? 420 : 300}
                label={t("chartLabel", { name: m.name, range: t(`range.${range}`) })}
              />
            ) : candles.error ? (
              <ErrorState error={candles.error} onRetry={candles.refetch} />
            ) : (
              <Skeleton className={view === "pro" ? "h-[420px]" : "h-[300px]"} />
            )}
          </Card>

          {view === "pro" && <OrderBook market={{ ...m, price }} />}

          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2 md:gap-6">
            <Card className="p-5 md:p-6">
              <h2 className="mb-3 text-h3">{t("facts")}</h2>
              <KeyValues items={facts} />
            </Card>
            <Card className="grid content-start gap-3 p-5 md:p-6">
              <h2 className="text-h3">{t("about")}</h2>
              <p className="text-text-muted">{m.about}</p>
            </Card>
          </div>
        </div>

        <aside className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:sticky lg:top-[88px]">
          {can("trade.place") && (
            <OrderTicket market={m} price={price} portfolio={portfolio.data} onViewOrders={() => router.push(href("/trade"))} />
          )}
          {held && (
            <Card className="grid gap-3 p-5">
              <h2 className="text-h3">{t("yourPosition")}</h2>
              <div className="grid gap-0.5">
                <Amount value={held.value} size="md" />
                <span className="num text-body-small text-text-muted">
                  {f.quantity(held.quantity, held.quantityDecimals)} {held.unit} · {t("avgPrice", { price: f.price(held.averagePrice, held.decimals) })}
                </span>
                <span className={cn("num text-body-small", changeTone(held.pnl.amount))}>
                  {f.money(held.pnl, "always")} ({f.change(held.pnlRatio)})
                </span>
              </div>
            </Card>
          )}
          {perps.length > 0 && (
            <Card className="overflow-hidden p-0">
              <h2 className="px-4 pb-1 pt-5 text-h3 md:px-6">{t("yourPerps")}</h2>
              <ul className="divide-y divide-border">
                {perps.map((p) => <li key={p.id}><PerpRow position={p} /></li>)}
              </ul>
            </Card>
          )}
          <OrdersList symbol={m.symbol} compact />
        </aside>
      </div>
    </>
  );
}
