"use client";

import { useTranslations } from "use-intl";
import { Card, Skeleton } from "@/components/ui/primitives";
import { useFormat } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";
import { useBook } from "./api";
import { useTradeFormat } from "./live";
import type { BookLevel, MarketDetail } from "./types";

/** Pro view: depth on each side of the price, and the latest trades. */
export function OrderBook({ market: m }: { market: MarketDetail }) {
  const t = useTranslations("trade");
  const f = useTradeFormat();
  const { time } = useFormat();
  const book = useBook(m.symbol, m.open);

  if (!m.open) {
    return (
      <Card className="p-5">
        <h2 className="text-h3">{t("book")}</h2>
        <p className="mt-2 text-body-small text-text-muted">{t("bookClosed")}</p>
      </Card>
    );
  }
  if (!book.data) return <Skeleton className="h-[360px] !rounded-xl" />;

  const { bids, asks, trades } = book.data;
  const max = Math.max(...[...bids, ...asks].map((l) => Number(l.quantity)));
  const spread = Number(asks[0].price) - Number(bids[0].price);

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Card className="overflow-hidden p-0">
        <h2 className="px-4 pb-3 pt-5 text-h3 md:px-5">{t("book")}</h2>
        <div className="num grid grid-cols-2 px-4 pb-1 text-caption text-text-muted md:px-5">
          <span>{t("priceUsd")}</span>
          <span className="text-end">{t("quantityShort")}</span>
        </div>
        <ul className="grid pb-1" aria-label={t("asks")}>
          {[...asks].reverse().map((l) => <Level key={`a${l.price}`} level={l} max={max} tone="ask" decimals={m.decimals} />)}
        </ul>
        <div className="num flex justify-between border-y border-border bg-surface-sunken px-4 py-1.5 text-body-small md:px-5">
          <span className="strong">{f.price(m.price, m.decimals)}</span>
          <span className="text-text-muted">{t("spread", { spread: f.plain(spread, m.decimals) })}</span>
        </div>
        <ul className="grid pb-3 pt-1" aria-label={t("bids")}>
          {bids.map((l) => <Level key={`b${l.price}`} level={l} max={max} tone="bid" decimals={m.decimals} />)}
        </ul>
      </Card>

      <Card className="overflow-hidden p-0">
        <h2 className="px-4 pb-3 pt-5 text-h3 md:px-5">{t("recentTrades")}</h2>
        <div className="num grid grid-cols-3 px-4 pb-1 text-caption text-text-muted md:px-5">
          <span>{t("priceUsd")}</span>
          <span className="text-end">{t("quantityShort")}</span>
          <span className="text-end">{t("time")}</span>
        </div>
        <ul className="grid pb-3">
          {trades.map((tr, i) => (
            <li key={i} className="num grid grid-cols-3 px-4 py-[3px] text-body-small md:px-5">
              <span className={tr.side === "buy" ? "text-positive" : "text-negative"}>{f.plain(tr.price, m.decimals)}</span>
              <span className="text-end">{tr.quantity}</span>
              <span className="text-end text-text-muted">{time(tr.at)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Level({ level, max, tone, decimals }: { level: BookLevel; max: number; tone: "bid" | "ask"; decimals: number }) {
  const f = useTradeFormat();
  const width = `${Math.max(4, (Number(level.quantity) / max) * 100)}%`;
  return (
    <li className="num relative grid grid-cols-2 px-4 py-[3px] text-body-small md:px-5">
      <span aria-hidden="true" className={cn("absolute inset-y-0 end-0", tone === "bid" ? "bg-positive-subtle" : "bg-negative-subtle")} style={{ width }} />
      <span className={cn("relative", tone === "bid" ? "text-positive" : "text-negative")}>{f.plain(level.price, decimals)}</span>
      <span className="relative text-end">{level.quantity}</span>
    </li>
  );
}
