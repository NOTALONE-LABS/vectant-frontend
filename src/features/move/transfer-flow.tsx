"use client";

import Decimal from "decimal.js";
import { CircleHelp } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslations } from "use-intl";
import { amountValid } from "@/components/shared/amount-input";
import { FlowPanel } from "@/components/shared/flow-panel";
import { QuoteSummary } from "@/components/shared/quote-summary";
import { ResultHeader } from "@/components/shared/result";
import { Button } from "@/components/ui/button";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { Card, Skeleton } from "@/components/ui/primitives";
import { useErrorMessage } from "@/lib/api/errors";
import { useHoldings, useQuote, useRates, useTransfer } from "@/lib/api/queries";
import type { Holding, Quote } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { canConvert, getAsset, money, type Money } from "@/lib/money";
import { AmountField, drafts, HoldingGroups, indicativeRate, isCrypto, isVolatile, labelOf, RateDivider, SourceRow, StepHeading, Summary, useFeeRate, useRateLine } from "./parts";
import { NETWORK_FEE, SignWithWallet } from "./sign-with-wallet";
import { useMoveFlow, type MoveFlow } from "./store";

type Stage = "pick" | "from" | "amount" | "review" | "sign" | "result";
type Kind = "transfer" | "convert";

interface Draft {
  stage: Stage;
  fromId?: string;
  toId?: string;
  amount: string;
  side: "send" | "receive";
}

const STEP: Record<Stage, number | undefined> = { pick: 1, from: 1, amount: 2, review: 3, sign: 3, result: undefined };

/** Whether `b` is a place `a` can move into. Not allowed means hidden, never disabled. */
export const canMove = (a: Holding, b: Holding) => a.id !== b.id && (a.asset === b.asset || canConvert(a.asset, b.asset).allowed);

interface Done {
  from: Holding;
  to: Holding;
  sent: Money;
  got: Money;
  rate: string;
}

export function TransferFlow({ flow }: { flow: Extract<MoveFlow, { kind: Kind }> }) {
  const kind = flow.kind;
  const t = useTranslations("move");
  const tc = useTranslations("common");
  const format = useFormat();
  const errorMessage = useErrorMessage();
  const rateLine = useRateLine();
  const feeRate = useFeeRate();
  const { close } = useMoveFlow();

  const [d, setD] = useState<Draft>(() => {
    const saved = drafts.read<Draft>(kind);
    if (saved && !flow.fromHoldingId && !flow.toHoldingId) return { ...saved, stage: saved.stage === "result" ? "pick" : saved.stage === "sign" ? "review" : saved.stage };
    return { stage: "pick", fromId: flow.fromHoldingId, toId: flow.toHoldingId, amount: "", side: "send" };
  });
  const [done, setDone] = useState<Done | null>(null);
  const update = (patch: Partial<Draft>) =>
    setD((prev) => {
      const next = { ...prev, ...patch };
      drafts.write(kind, next);
      return next;
    });

  const holdingsQ = useHoldings();
  const transferM = useTransfer();
  const { data: rates } = useRates();
  const holdings = useMemo(() => holdingsQ.data?.items ?? [], [holdingsQ.data]);
  const funded = holdings.filter((h) => Number(h.balance.amount) > 0);

  const from = holdings.find((h) => h.id === d.fromId) ?? funded.find((h) => h.asset === "USD") ?? funded[0];
  const targets = from ? holdings.filter((h) => canMove(from, h)) : [];
  // Convert opens with a destination already chosen: a stablecoin for cash, otherwise the first allowed.
  const fallbackTo = kind === "convert" ? targets.find((h) => getAsset(h.asset).kind === "stablecoin") ?? targets[0] : undefined;
  const to = targets.find((h) => h.id === d.toId) ?? fallbackTo;

  const quoteQ = useQuote(from && to && d.amount ? { from: from.asset, to: to.asset, amount: d.amount, side: d.side, route: "internal" } : null);
  const quote: Quote | undefined = quoteQ.data;
  const sendValue = d.side === "send" ? d.amount : quote?.send.amount ?? "";
  const getsValue = d.side === "receive" ? d.amount : quote?.receive.amount ?? "";
  const sent = from ? money(sendValue || "0", from.asset) : undefined;
  const got = to ? money(getsValue || "0", to.asset) : undefined;
  const ok = from && amountValid(sendValue, from.balance) && Number(getsValue) > 0;

  const cryptoInvolved = from && to && (isCrypto(from.asset) || isCrypto(to.asset));
  // Wallets are non-custodial: anything leaving one is signed by the member's wallet in the browser.
  const fromWallet = from?.kind === "crypto";
  const networkFee = fromWallet ? NETWORK_FEE[from.chain ?? ""] ?? "—" : tc("quote.noNetworkFee");
  const volatileAsset = to && isVolatile(to.asset) ? to.asset : from && isVolatile(from.asset) ? from.asset : undefined;
  const buying = to && volatileAsset === to.asset;
  const title = d.stage === "sign" ? t("sign.title") : kind === "convert" ? t("transfer.titleConvert") : t("transfer.titleTransfer");

  const hint = !from
    ? ""
    : from.kind === "cash"
      ? t("transfer.hintCash")
      : getAsset(from.asset).kind === "stablecoin"
        ? t("transfer.hintStable")
        : t("transfer.hintCrypto", { asset: from.asset });

  const submit = () => {
    if (!from || !to || !sent || !got || !quote) return;
    transferM.mutate(
      { fromHoldingId: from.id, toHoldingId: to.id, amount: sent },
      {
        onError: () => setD((prev) => ({ ...prev, stage: "review" })),
        onSuccess: (tx) => {
          const arrived = tx.amount.asset === to.asset ? tx.amount : got;
          setDone({ from, to, sent, got: arrived, rate: tx.rate ?? quote.rate });
          drafts.clear(kind);
          setD((prev) => ({ ...prev, stage: "result" }));
        },
      },
    );
  };

  const after = (h: Holding, delta: Decimal.Value) => format.money(money(new Decimal(h.balance.amount).plus(delta).toString(), h.asset));
  let body: React.ReactNode = null;
  let footer: React.ReactNode = null;
  let back: Stage | undefined;

  if (holdingsQ.isPending) {
    body = (
      <div className="grid gap-3">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
    );
  } else if (!from) {
    body = <Alert tone="info" title={t("transfer.nothingHere")} />;
  } else if (d.stage === "from") {
    back = "pick";
    body = (
      <>
        <StepHeading>{t("transfer.chooseFrom")}</StepHeading>
        <HoldingGroups
          holdings={funded}
          value={from.id}
          label={t("from")}
          onChange={(id) => {
            const next = holdings.find((h) => h.id === id)!;
            update({ fromId: id, toId: to && canMove(next, to) ? to.id : undefined, stage: "pick", amount: "", side: "send" });
          }}
        />
      </>
    );
  } else if (d.stage === "pick") {
    body = (
      <>
        <div className="grid gap-2">
          <StepHeading>{t("from")}</StepHeading>
          <SourceRow holding={from} changeLabel={t("transfer.changeFrom")} onChange={() => update({ stage: "from" })} />
        </div>
        <div className="grid gap-2">
          <StepHeading>{t("to")}</StepHeading>
          <HoldingGroups holdings={targets} value={to?.id} label={t("to")} onChange={(id) => update({ toId: id })} />
          <p className="flex gap-2 text-body-small text-text-muted">
            <CircleHelp className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            {hint}
          </p>
        </div>
      </>
    );
    footer = (
      <Button variant="primary" size="lg" disabled={!to} onClick={() => update({ stage: "amount", toId: to?.id })}>
        {tc("continue")}
      </Button>
    );
  } else if (d.stage === "amount" && to) {
    back = "pick";
    const rows = [
      { label: t("transfer.fee", { rate: feeRate(quote?.feeRate ?? 0) }), value: quote ? (Number(quote.fee.amount) === 0 ? tc("quote.noFee") : format.money(quote.fee)) : "—" },
      ...(cryptoInvolved ? [{ label: tc("quote.networkFee"), value: networkFee }] : []),
      { label: tc("quote.arrives"), value: t("transfer.arrivesSeconds") },
    ];
    body = (
      <>
        <AmountField label={t("transfer.fromLabel", { name: labelOf(from) })} asset={from.asset} mark={from.kind === "cash" ? from.asset.slice(0, 2) : from.asset} value={sendValue} available={from.balance} onChange={(v) => update({ amount: v, side: "send" })} autoFocus={!d.amount} />
        {from.asset !== to.asset && <RateDivider>{rateLine(from.asset, to.asset, quote?.rate ?? indicativeRate(from.asset, to.asset, rates))}</RateDivider>}
        <AmountField label={t("transfer.toLabel", { name: labelOf(to) })} asset={to.asset} mark={to.kind === "cash" ? to.asset.slice(0, 2) : to.asset} value={getsValue} onChange={(v) => update({ amount: v, side: "receive" })} />
        {Number(d.amount) > 0 && <QuoteSummary rows={rows} quote={quote} priceMoves={Boolean(volatileAsset)} />}
      </>
    );
    footer = (
      <Button variant="primary" size="lg" disabled={!ok || !quote} onClick={() => update({ stage: "review" })}>
        {tc("review")}
      </Button>
    );
  } else if (d.stage === "review" && to && sent && got && quote) {
    back = "amount";
    const values = { amount: format.money(sent), from: labelOf(from), to: labelOf(to), gets: format.money(got), b: (c: React.ReactNode) => <b>{c}</b> };
    body = (
      <>
        <Summary>{t.rich(from.asset === to.asset ? "transfer.summaryTransfer" : "transfer.summaryConvert", values)}</Summary>
        <Card className="p-4">
          <KeyValues
            items={[
              ...(from.asset !== to.asset ? [{ label: volatileAsset ? tc("quote.price") : tc("quote.rate"), value: rateLine(from.asset, to.asset, quote.rate) }] : []),
              { label: t("transfer.fee", { rate: feeRate(quote.feeRate) }), value: Number(quote.fee.amount) === 0 ? tc("quote.noFee") : format.money(quote.fee) },
              { label: t("transfer.after", { name: labelOf(from) }), value: after(from, new Decimal(sent.amount).neg()) },
              { label: t("transfer.after", { name: labelOf(to) }), value: after(to, got.amount) },
            ]}
          />
        </Card>
        {volatileAsset && (
          <Alert tone="warning" title={t("transfer.priceMovesTitle", { asset: volatileAsset })}>
            {buying ? t("transfer.priceMovesBuy", { asset: volatileAsset }) : t("transfer.priceMovesSell")}
          </Alert>
        )}
        <Alert tone="info" title={t("transfer.noApproval")} />
        {transferM.isError && <Alert tone="negative" title={t("send.errorTitle")}>{errorMessage(transferM.error)}</Alert>}
      </>
    );
    footer = (
      <Button variant="primary" size="lg" loading={transferM.isPending} onClick={() => (fromWallet ? update({ stage: "sign" }) : submit())}>
        {kind === "convert" ? t("transfer.convertAmount", { amount: format.money(sent) }) : t("transfer.transferAmount", { amount: format.money(sent) })}
      </Button>
    );
  } else if (d.stage === "sign" && to && sent) {
    back = "review";
    body = (
      <SignWithWallet
        busy={transferM.isPending}
        onSigned={submit}
        onReject={() => update({ stage: "review" })}
        rows={[
          { label: t("sign.amount"), value: format.money(sent) },
          { label: t("sign.network"), value: from.chain },
          { label: t("sign.to"), value: labelOf(to) },
          { label: t("sign.networkFee"), value: networkFee },
        ]}
      />
    );
  } else if (d.stage === "result" && done) {
    const converted = done.from.asset !== done.to.asset;
    body = (
      <>
        <ResultHeader tone="success" title={converted && kind === "convert" ? t("transfer.convertedTitle") : t("transfer.transferredTitle")}>
          {t("transfer.resultBody", { amount: format.money(done.got), name: labelOf(done.to) })}
        </ResultHeader>
        <Card className="p-4">
          <KeyValues
            items={[
              { label: labelOf(done.from), value: after(done.from, new Decimal(done.sent.amount).neg()) },
              { label: labelOf(done.to), value: after(done.to, done.got.amount) },
              ...(converted ? [{ label: isVolatile(done.from.asset) || isVolatile(done.to.asset) ? t("transfer.priceGot") : t("transfer.rateGot"), value: rateLine(done.from.asset, done.to.asset, done.rate) }] : []),
            ]}
          />
        </Card>
      </>
    );
    footer = (
      <>
        <Button
          size="lg"
          onClick={() => {
            setDone(null);
            transferM.reset();
            update({ stage: "pick", amount: "", side: "send", fromId: done.from.id, toId: done.to.id });
          }}
        >
          {t("transfer.makeAnother")}
        </Button>
        <Button variant="primary" size="lg" onClick={close}>
          {tc("done")}
        </Button>
      </>
    );
  }

  return (
    <FlowPanel
      open
      onOpenChange={(o) => !o && close()}
      title={title}
      step={holdingsQ.isPending ? 1 : STEP[d.stage]}
      steps={3}
      stepKey={d.stage}
      onBack={back && !transferM.isPending ? () => update({ stage: back }) : undefined}
      footer={footer || undefined}
    >
      {body}
    </FlowPanel>
  );
}
