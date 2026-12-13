"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/controls";
import { EmptyState } from "@/components/ui/page";
import { Card, Chip, CodeMark, Skeleton } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { useAccess } from "@/lib/access";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { useCancelOrder, useOrders } from "./api";
import { useTradeError } from "./errors";
import { markOf, useTradeFormat } from "./live";
import type { Order } from "./types";

/** Open orders, which can be cancelled, and the history of filled and cancelled ones. */
export function OrdersList({ symbol, compact }: { symbol?: string; compact?: boolean }) {
  const t = useTranslations("trade");
  const [status, setStatus] = useState<"open" | "history">("open");
  const orders = useOrders(status);
  const items = (orders.data?.items ?? []).filter((o) => !symbol || o.symbol === symbol);

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3 pt-5 md:px-6">
        <h2 className="text-h3">{t("orders")}</h2>
        <Segmented label={t("orders")} value={status} onChange={setStatus} options={[{ value: "open", label: t("openOrders") }, { value: "history", label: t("history") }]} />
      </div>
      {orders.error ? (
        <ErrorState error={orders.error} onRetry={orders.refetch} />
      ) : !orders.data ? (
        <div className="grid gap-px" aria-busy="true">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-[64px] !rounded-none" />)}
        </div>
      ) : items.length === 0 ? (
        compact ? (
          <p className="px-4 pb-6 text-body-small text-text-muted md:px-6">{status === "open" ? t("noOpenOrders") : t("noHistory")}</p>
        ) : (
          <EmptyState title={status === "open" ? t("noOpenOrders") : t("noHistory")} body={status === "open" ? t("noOpenOrdersBody") : undefined} />
        )
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {items.map((o) => <li key={o.id}><OrderRow order={o} showMarket={!symbol} /></li>)}
        </ul>
      )}
    </Card>
  );
}

function OrderRow({ order: o, showMarket }: { order: Order; showMarket: boolean }) {
  const t = useTranslations("trade");
  const f = useTradeFormat();
  const { when } = useFormat();
  const href = useLocalePath();
  const { can } = useAccess();
  const cancel = useCancelOrder();
  const errorText = useTradeError();
  const verb = o.perpSide ? t(`perpSide.${o.perpSide}`) : t(`side.${o.side}`);
  const price = o.filledPrice ?? o.limitPrice;

  const statusChip =
    o.status === "open" ? (
      <Chip variant="info">{o.waitsForOpen ? t("waitsForOpen") : t("status.open")}</Chip>
    ) : o.status === "filled" ? (
      <Chip variant="positive">{t("status.filled")}</Chip>
    ) : (
      <Chip>{t("status.cancelled")}</Chip>
    );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 md:px-6">
      <span className="flex min-w-0 items-center gap-3">
        {showMarket && <CodeMark code={markOf(o.symbol)} />}
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2">
            {showMarket ? (
              <Link href={href(`/trade/${o.symbol}`)} className="strong truncate hover:underline">
                {verb} {o.symbol}
              </Link>
            ) : (
              <span className="strong">{verb}</span>
            )}
            {statusChip}
          </span>
          <span className="num block truncate text-body-small text-text-muted">
            {t(`type.${o.type}`)}
            {o.leverage ? ` · ${o.leverage}×` : ""} · {f.quantity(o.quantity, o.quantityDecimals)} {o.unit}
            {price ? ` · ${f.price(price, o.decimals)}` : ""} · {when(o.updatedAt)}
          </span>
        </span>
      </span>
      <span className="flex items-center gap-3">
        <span className="num hidden text-end sm:block">{f.money(o.notional)}</span>
        {o.status === "open" && can("trade.place") && (
          <Button
            size="sm"
            variant="ghost"
            loading={cancel.isPending}
            onClick={() =>
              cancel.mutate(o.id, {
                onSuccess: () => toast(t("cancelledToast")),
                onError: (e) => toast(errorText(e)),
              })
            }
          >
            {t("cancel")}
          </Button>
        )}
      </span>
    </div>
  );
}
