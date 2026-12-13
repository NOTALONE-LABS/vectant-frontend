"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { EmptyState } from "@/components/ui/page";
import { Card, CardHeader, Chip, CodeMark, Skeleton } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { useAccess } from "@/lib/access";
import { useLocalePath } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import { useClosePerp, usePortfolio } from "./api";
import { useTradeError } from "./errors";
import { changeTone, markOf, useTradeFormat } from "./live";
import type { PerpPosition, Portfolio, Position } from "./types";

/** Total value, today's change and buying power. */
export function PortfolioSummary({ portfolio }: { portfolio?: Portfolio }) {
  const t = useTranslations("trade");
  const f = useTradeFormat();
  if (!portfolio) return <Skeleton className="h-[132px] !rounded-xl" />;
  return (
    <Card className="grid gap-5 p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:p-6">
      <div className="grid gap-1">
        <span className="text-body-small text-text-muted">{t("portfolioValue")}</span>
        <Amount value={portfolio.value} size="xl" />
        <span className={cn("num text-body-small", changeTone(portfolio.dayChange.amount))}>
          {f.money(portfolio.dayChange, "always")} ({f.change(portfolio.dayChangeRatio)}) <span className="text-text-muted">{t("today")}</span>
        </span>
      </div>
      <div className="grid gap-0.5 md:text-end">
        <span className="text-body-small text-text-muted">{t("buyingPower")}</span>
        <Amount value={portfolio.buyingPower} size="md" />
        <span className="text-caption text-text-muted">{t("fundedFrom", { account: portfolio.fundingAccount })}</span>
      </div>
    </Card>
  );
}

/** What the business holds: spot positions, then open perps. */
export function PortfolioList({ onBrowse }: { onBrowse: () => void }) {
  const t = useTranslations("trade");
  const portfolio = usePortfolio();

  if (portfolio.error) return <Card><ErrorState error={portfolio.error} onRetry={portfolio.refetch} /></Card>;
  if (!portfolio.data) return <Skeleton className="h-[320px] !rounded-xl" />;
  const { positions, perps } = portfolio.data;
  if (positions.length === 0 && perps.length === 0) {
    return (
      <Card>
        <EmptyState title={t("emptyPortfolioTitle")} body={t("emptyPortfolioBody")} action={<Button variant="primary" onClick={onBrowse}>{t("browseMarkets")}</Button>} />
      </Card>
    );
  }
  return (
    <div className="grid gap-6">
      {positions.length > 0 && (
        <Card className="overflow-hidden p-0">
          <CardHeader title={t("positions")} />
          <ul className="divide-y divide-border">
            {positions.map((p) => <li key={p.symbol}><PositionRow position={p} /></li>)}
          </ul>
        </Card>
      )}
      {perps.length > 0 && (
        <Card className="overflow-hidden p-0">
          <CardHeader title={t("perpPositions")} />
          <ul className="divide-y divide-border">
            {perps.map((p) => <li key={p.id}><PerpRow position={p} /></li>)}
          </ul>
        </Card>
      )}
    </div>
  );
}

function PositionRow({ position: p }: { position: Position }) {
  const t = useTranslations("trade");
  const href = useLocalePath();
  const f = useTradeFormat();
  return (
    <Link href={href(`/trade/${p.symbol}`)} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 md:px-6 transition-colors duration-fast hover:bg-surface-sunken">
      <span className="flex min-w-0 items-center gap-3">
        <CodeMark code={markOf(p.symbol)} />
        <span className="min-w-0">
          <span className="strong block truncate">{p.name}</span>
          <span className="num block truncate text-body-small text-text-muted">
            {f.quantity(p.quantity, p.quantityDecimals)} {p.unit} · {t("avgPrice", { price: f.price(p.averagePrice, p.decimals) })}
          </span>
        </span>
      </span>
      <span className="grid justify-items-end">
        <Amount value={p.value} />
        <span className={cn("num text-body-small", changeTone(p.pnl.amount))}>
          {f.money(p.pnl, "always")} ({f.change(p.pnlRatio)})
        </span>
      </span>
    </Link>
  );
}

/** One perp position. Closing it asks first, because it sells at the market price. */
export function PerpRow({ position: p }: { position: PerpPosition }) {
  const t = useTranslations("trade");
  const f = useTradeFormat();
  const { can } = useAccess();
  const [open, setOpen] = useState(false);
  const close = useClosePerp();
  const errorText = useTradeError();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 md:px-6">
      <span className="flex min-w-0 items-center gap-3">
        <CodeMark code={markOf(p.symbol)} />
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <span className="strong truncate">{p.symbol}</span>
            <Chip variant={p.side === "long" ? "positive" : "negative"}>{t(`perpSide.${p.side}`)} {p.leverage}×</Chip>
          </span>
          <span className="num block truncate text-body-small text-text-muted">
            {f.quantity(p.quantity, p.quantityDecimals)} · {t("entryAt", { price: f.price(p.entryPrice, p.decimals) })}
          </span>
        </span>
      </span>
      <span className="flex items-center gap-3">
        <span className="grid justify-items-end">
          <span className={cn("num strong", changeTone(p.pnl.amount))}>{f.money(p.pnl, "always")}</span>
          <span className="num text-body-small text-text-muted">{t("marginOf", { amount: f.money(p.margin) })}</span>
        </span>
        {can("trade.place") && (
          <Button size="sm" onClick={() => setOpen(true)}>
            {t("close")}
          </Button>
        )}
      </span>

      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) close.reset(); }} title={t("closeTitle", { symbol: p.symbol })}>
        <div className="grid gap-5 px-5 pb-5 pt-2">
          <p className="text-text-muted">{t("closeBody")}</p>
          <KeyValues
            items={[
              { label: t("markPrice"), value: <span className="num">{f.price(p.price, p.decimals)}</span> },
              { label: t("size"), value: <span className="num">{f.quantity(p.quantity, p.quantityDecimals)}</span> },
              { label: t("margin"), value: <Amount value={p.margin} /> },
              { label: t("unrealised"), value: <span className={cn("num strong", changeTone(p.pnl.amount))}>{f.money(p.pnl, "always")}</span> },
            ]}
          />
          {close.error && <Alert tone="negative" title={errorText(close.error)} />}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>{t("keepOpen")}</Button>
            <Button
              variant="primary"
              loading={close.isPending}
              onClick={() =>
                close.mutate(p.id, {
                  onSuccess: () => {
                    setOpen(false);
                    toast(t("closedToast", { symbol: p.symbol }));
                  },
                })
              }
            >
              {t("closePosition")}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
