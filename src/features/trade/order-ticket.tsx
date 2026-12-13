"use client";

import Decimal from "decimal.js";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { AmountInput, cleanAmount } from "@/components/shared/amount-input";
import { ResultHeader } from "@/components/shared/result";
import { Button } from "@/components/ui/button";
import { Checkbox, Segmented, Slider } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/dialog";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { TextField } from "@/components/ui/field";
import { Card } from "@/components/ui/primitives";
import { useFormat } from "@/lib/i18n/format";
import { money } from "@/lib/money";
import { useAcknowledgePerps, usePlaceOrder } from "./api";
import { useTradeError } from "./errors";
import { useTradeFormat } from "./live";
import type { MarketDetail, Order, OrderSide, OrderType, PerpSide, Portfolio } from "./types";

const SPOT_FEE = 0.001;
const PERP_FEE = 0.0005;

const floorTo = (d: Decimal, places: number) => d.toDecimalPlaces(places, Decimal.ROUND_DOWN);

interface TicketProps {
  market: MarketDetail;
  /** The streaming price. */
  price: string;
  portfolio?: Portfolio;
  onViewOrders: () => void;
}

/**
 * Buy and sell, or go long and short on perps. Spot buys are entered as an amount of
 * dollars; sells as a quantity of what you hold; perps as the margin to put up.
 * One primary action: Review. Placing happens in the review dialog.
 */
export function OrderTicket({ market: m, price, portfolio, onViewOrders }: TicketProps) {
  const t = useTranslations("trade");
  const f = useTradeFormat();
  const { time, day } = useFormat();
  const isPerp = m.category === "perps";
  const held = portfolio?.positions.find((p) => p.symbol === m.symbol);
  const canSell = !isPerp && held && new Decimal(held.quantity).gt(0);

  const [side, setSide] = useState<OrderSide>("buy");
  const [perpSide, setPerpSide] = useState<PerpSide>("long");
  const [chosenType, setType] = useState<OrderType>("market");
  const [amount, setAmount] = useState("");
  const [limit, setLimit] = useState("");
  const [leverage, setLeverage] = useState(Math.min(5, m.maxLeverage ?? 1));
  const [review, setReview] = useState(false);

  // Market orders need the market open; while it's closed, only limit orders are offered.
  const type: OrderType = m.open ? chosenType : "limit";
  const selling = !isPerp && side === "sell" && canSell;
  const effectivePrice = new Decimal(type === "limit" && limit ? limit : price || 0);
  const priced = effectivePrice.gt(0);
  const value = new Decimal(amount || 0);

  // Work out quantity and cost from what was typed.
  let quantity = new Decimal(0);
  let notional = new Decimal(0);
  let fee = new Decimal(0);
  let total = new Decimal(0);
  if (priced && value.gt(0)) {
    if (isPerp) {
      quantity = floorTo(value.mul(leverage).div(effectivePrice), m.quantityDecimals);
      notional = quantity.mul(effectivePrice);
      fee = notional.mul(PERP_FEE);
      total = notional.div(leverage).plus(fee);
    } else if (selling) {
      quantity = floorTo(value, m.quantityDecimals);
      notional = quantity.mul(effectivePrice);
      fee = notional.mul(SPOT_FEE);
      total = notional.minus(fee);
    } else {
      quantity = floorTo(value.div(effectivePrice.mul(1 + SPOT_FEE)), m.quantityDecimals);
      notional = quantity.mul(effectivePrice);
      fee = notional.mul(SPOT_FEE);
      total = notional.plus(fee);
    }
  }

  const buyingPower = portfolio?.buyingPower;
  const spendAvailable = !selling ? buyingPower : undefined;
  const overSpend = !selling && buyingPower && value.gt(buyingPower.amount);
  const overHolding = selling && held && value.gt(held.quantity);
  const tooSmall = value.gt(0) && quantity.lte(0);
  const ready = priced && quantity.gt(0) && !overSpend && !overHolding && (type === "market" || new Decimal(limit || 0).gt(0));

  const liquidation = isPerp && priced
    ? effectivePrice.mul(perpSide === "long" ? new Decimal(1).minus(new Decimal(1).div(leverage).minus(0.005)) : new Decimal(1).plus(new Decimal(1).div(leverage).minus(0.005)))
    : undefined;

  const actionLabel = isPerp ? t(`perpSide.${perpSide}`) : t(`side.${selling ? "sell" : "buy"}`);
  const reset = () => {
    setAmount("");
    setLimit("");
  };

  const rows = [
    { label: type === "limit" ? t("limitPrice") : t("marketPrice"), value: <span className="num">{priced ? f.price(effectivePrice.toFixed(m.decimals), m.decimals) : "—"}</span> },
    {
      label: isPerp ? t("positionSize") : selling ? t("youSell") : t("youGet"),
      value: <span className="num">{quantity.gt(0) ? `${f.quantity(quantity.toString(), m.quantityDecimals)} ${m.unit}` : "—"}</span>,
    },
    ...(isPerp && liquidation ? [{ label: t("liquidationPrice"), value: <span className="num">{quantity.gt(0) ? f.price(liquidation.toFixed(m.decimals), m.decimals) : "—"}</span> }] : []),
    { label: t("fee", { rate: f.ratio(isPerp ? PERP_FEE : SPOT_FEE, 2) }), value: <span className="num">{quantity.gt(0) ? f.money(money(fee.toFixed(2), "USD")) : "—"}</span> },
    {
      label: isPerp ? t("totalMargin") : selling ? t("youReceive") : t("totalCost"),
      value: <span className="num strong">{quantity.gt(0) ? f.money(money(total.toFixed(2), "USD")) : "—"}</span>,
    },
  ];

  return (
    <Card className="grid grid-cols-[minmax(0,1fr)] gap-5 p-5">
      <h2 className="text-h3">{isPerp ? t("ticketPerp") : t("ticket")}</h2>

      {isPerp ? (
        <Segmented label={t("direction")} value={perpSide} onChange={setPerpSide} options={[{ value: "long", label: t("perpSide.long") }, { value: "short", label: t("perpSide.short") }]} />
      ) : canSell ? (
        <Segmented label={t("direction")} value={side} onChange={(v) => { setSide(v); setAmount(""); }} options={[{ value: "buy", label: t("side.buy") }, { value: "sell", label: t("side.sell") }]} />
      ) : null}

      {m.open ? (
        <Segmented label={t("orderType")} value={type} onChange={setType} options={[{ value: "market", label: t("type.market") }, { value: "limit", label: t("type.limit") }]} />
      ) : (
        <Alert tone="info" title={t("closedTitle")}>
          {m.nextOpenAt ? t("closedBody", { day: day(m.nextOpenAt), time: time(m.nextOpenAt) }) : t("closedBodyNoTime")}
        </Alert>
      )}

      {type === "limit" && (
        <TextField
          label={t("limitPriceUsd")}
          inputMode="decimal"
          value={limit}
          placeholder={Number(price).toFixed(m.decimals)}
          onChange={(e) => setLimit(cleanAmount(e.target.value, "ETH").replace(/(\.\d*)/, (d) => d.slice(0, m.decimals + 1)))}
          hint={t("limitHint", { side: actionLabel.toLowerCase() })}
        />
      )}

      {isPerp && (
        <div className="grid gap-2">
          <div className="flex items-baseline justify-between">
            <span className="text-body-small text-text-muted">{t("leverage")}</span>
            <span className="num strong">{leverage}×</span>
          </div>
          <Slider label={t("leverage")} value={leverage} onValueChange={setLeverage} min={1} max={m.maxLeverage ?? 1} step={1} />
          <span className="flex justify-between text-caption text-text-muted num"><span>1×</span><span>{m.maxLeverage}×</span></span>
        </div>
      )}

      {/* Lets the large input shrink to the ticket's width. */}
      <div className="[&_input]:w-0">
      <AmountInput
        label={isPerp ? t("marginLabel") : selling ? t("quantityLabel") : t("amountLabel")}
        value={amount}
        onChange={(v) => setAmount(selling ? cleanAmount(v, "ETH").replace(/(\.\d*)/, (d) => d.slice(0, m.quantityDecimals + 1)) : v)}
        asset={selling ? m.symbol : "USD"}
        mark={selling ? m.symbol.slice(0, 4) : "US"}
        available={selling && held ? money(held.quantity, m.symbol) : spendAvailable}
        error={tooSmall ? t("tooSmall") : undefined}
      />
      </div>

      <KeyValues items={rows} />

      <Button variant="primary" size="lg" disabled={!ready} onClick={() => setReview(true)}>
        {t("reviewAction", { action: actionLabel, symbol: m.symbol })}
      </Button>
      {type === "market" && <p className="-mt-2 text-center text-caption text-text-muted">{t("marketNote")}</p>}

      {review && (
        <ReviewDialog
          market={m}
          order={{ type, side: selling ? "sell" : "buy", perpSide, leverage, quantity: quantity.toString(), price: effectivePrice.toFixed(m.decimals), limit: type === "limit" ? limit : undefined, total, fee }}
          acknowledged={portfolio?.perpsAcknowledged ?? false}
          actionLabel={actionLabel}
          onClose={() => setReview(false)}
          onDone={() => { setReview(false); reset(); }}
          onViewOrders={() => { setReview(false); reset(); onViewOrders(); }}
        />
      )}
    </Card>
  );
}

interface Draft {
  type: OrderType;
  side: OrderSide;
  perpSide: PerpSide;
  leverage: number;
  quantity: string;
  price: string;
  limit?: string;
  total: Decimal;
  fee: Decimal;
}

function ReviewDialog({ market: m, order, acknowledged, actionLabel, onClose, onDone, onViewOrders }: {
  market: MarketDetail; order: Draft; acknowledged: boolean; actionLabel: string; onClose: () => void; onDone: () => void; onViewOrders: () => void;
}) {
  const t = useTranslations("trade");
  const f = useTradeFormat();
  const isPerp = m.category === "perps";
  const place = usePlaceOrder();
  const acknowledge = useAcknowledgePerps();
  const errorText = useTradeError();
  const [accepted, setAccepted] = useState(false);
  const [result, setResult] = useState<Order>();
  const needsAck = isPerp && !acknowledged;

  const submit = async () => {
    if (needsAck) await acknowledge.mutateAsync();
    place.mutate(
      {
        symbol: m.symbol,
        type: order.type,
        side: isPerp ? undefined : order.side,
        perpSide: isPerp ? order.perpSide : undefined,
        leverage: isPerp ? order.leverage : undefined,
        quantity: order.quantity,
        limitPrice: order.limit,
      },
      { onSuccess: setResult },
    );
  };

  const qty = `${f.quantity(order.quantity, m.quantityDecimals)} ${m.unit}`;
  const priceText = f.price(order.price, m.decimals);
  const totalMoney = money(order.total.toFixed(2), "USD");

  if (result) {
    const filled = result.status === "filled";
    return (
      <Dialog open onOpenChange={(v) => !v && onDone()} title={t("reviewTitle")}>
        <div className="grid gap-6 px-5 pb-5 pt-2">
          <ResultHeader tone={filled ? "success" : "pending"} title={filled ? t("filledTitle") : t("placedTitle")}>
            {filled
              ? t("filledBody", { action: actionLabel, quantity: `${f.quantity(result.quantity, result.quantityDecimals)} ${result.unit}`, price: f.price(result.filledPrice ?? order.price, m.decimals) })
              : result.waitsForOpen
                ? t("placedClosedBody", { price: priceText })
                : t("placedBody", { price: priceText })}
          </ResultHeader>
          <div className="flex flex-wrap justify-end gap-2">
            <Button onClick={onViewOrders}>{t("viewOrders")}</Button>
            <Button variant="primary" onClick={onDone}>{t("done")}</Button>
          </div>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t("reviewTitle")} onBack={onClose}>
      <div className="grid gap-5 px-5 pb-5 pt-2">
        <p className="strong">
          {isPerp
            ? t("sentencePerp", { verb: t(`perpVerb.${order.perpSide}`), quantity: qty, leverage: order.leverage, margin: f.money(totalMoney) })
            : order.type === "market"
              ? t(order.side === "buy" ? "sentenceBuyMarket" : "sentenceSellMarket", { quantity: qty, name: m.name, total: f.money(totalMoney) })
              : t(order.side === "buy" ? "sentenceBuyLimit" : "sentenceSellLimit", { quantity: qty, name: m.name, price: priceText })}
        </p>
        <KeyValues
          items={[
            { label: t("orderType"), value: t(`type.${order.type}`) },
            { label: order.type === "limit" ? t("limitPrice") : t("marketPrice"), value: <span className="num">{priceText}</span> },
            ...(isPerp ? [{ label: t("leverage"), value: <span className="num">{order.leverage}×</span> }] : []),
            { label: t("feeShort"), value: <span className="num">{f.money(money(order.fee.toFixed(2), "USD"))}</span> },
            { label: isPerp ? t("totalMargin") : order.side === "sell" ? t("youReceive") : t("totalCost"), value: <Amount value={totalMoney} /> },
          ]}
        />
        {order.type === "market" && <Alert tone="warning" title={t("priceMovesTitle")}>{t("priceMovesBody")}</Alert>}
        {needsAck && (
          <div className="grid gap-3 rounded-lg border border-warning-border bg-warning-subtle p-4">
            <p className="strong">{t("risk.title")}</p>
            <ul className="grid list-disc gap-1 ps-5 text-body-small">
              <li>{t("risk.one")}</li>
              <li>{t("risk.two")}</li>
              <li>{t("risk.three")}</li>
            </ul>
            <Checkbox checked={accepted} onCheckedChange={setAccepted} label={t("risk.accept")} />
          </div>
        )}
        {place.error && <Alert tone="negative" title={errorText(place.error)} />}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{t("edit")}</Button>
          <Button variant="primary" loading={place.isPending || acknowledge.isPending} disabled={needsAck && !accepted} onClick={submit}>
            {t("placeAction", { action: actionLabel })}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
