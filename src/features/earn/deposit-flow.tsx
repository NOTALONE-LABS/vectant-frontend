"use client";

import Decimal from "decimal.js";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { AmountInput, amountValid } from "@/components/shared/amount-input";
import { ConfirmIdentity } from "@/components/shared/confirm-identity";
import { FlowPanel } from "@/components/shared/flow-panel";
import { PickGroup } from "@/components/shared/pick";
import { ResultHeader } from "@/components/shared/result";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { useErrorMessage } from "@/lib/api/errors";
import { useFormat } from "@/lib/i18n/format";
import { getAsset } from "@/lib/money";
import { useDeposit, type ProductDetail } from "./api";
import { holdingTitle, usePercent, useNotice, useTerm } from "./shared";

type Step = "amount" | "review" | "identity" | "result";
const ORDER: Step[] = ["amount", "review", "identity"];

/** Deposit into a yield product: amount → review with terms and risk → confirm it's you → result. */
export function DepositFlow({ product: p, open, onOpenChange }: { product: ProductDetail; open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations("earn.deposit");
  const te = useTranslations("earn");
  const tc = useTranslations("common");
  const format = useFormat();
  const pct = usePercent();
  const term = useTerm();
  const notice = useNotice();
  const errorMessage = useErrorMessage();
  const deposit = useDeposit();

  const [step, setStep] = useState<Step>("amount");
  const [sourceId, setSourceId] = useState(p.sources[0]?.id);
  const [amount, setAmount] = useState("");
  const [understood, setUnderstood] = useState(false);
  // When the flow opened: the term of a fixed deposit is counted from today.
  const [openedAt] = useState(() => Date.now());

  const source = p.sources.find((s) => s.id === sourceId);
  const belowMinimum = amount !== "" && new Decimal(amount || 0).lt(p.minimum.amount);
  const valid = amountValid(amount, source?.balance) && !belowMinimum;
  const value = { amount: amount || "0", asset: p.asset };
  const yearly = { amount: new Decimal(amount || 0).mul(p.rate).toDecimalPlaces(getAsset(p.asset).maxDecimals).toString(), asset: p.asset };
  const maturity = p.termDays ? new Date(openedAt + p.termDays * 86_400_000).toISOString() : undefined;

  const back = step === "review" ? () => setStep("amount") : step === "identity" ? () => setStep("review") : undefined;
  const submit = () => source && deposit.mutate({ productId: p.id, fromHoldingId: source.id, amount }, { onSettled: () => setStep("result") });

  const footer =
    step === "amount" ? (
      <Button variant="primary" size="lg" disabled={!valid} onClick={() => setStep("review")}>
        {tc("review")}
      </Button>
    ) : step === "review" ? (
      <Button variant="primary" size="lg" disabled={!understood} onClick={() => setStep("identity")}>
        {t("confirm", { amount: format.money(value) })}
      </Button>
    ) : step === "result" ? (
      deposit.isError ? (
        <>
          <Button onClick={() => onOpenChange(false)}>{tc("close")}</Button>
          <Button variant="primary" onClick={() => (deposit.reset(), setStep("amount"))}>
            {tc("retry")}
          </Button>
        </>
      ) : (
        <Button variant="primary" size="lg" onClick={() => onOpenChange(false)}>
          {tc("done")}
        </Button>
      )
    ) : undefined;

  return (
    <FlowPanel
      open={open}
      onOpenChange={onOpenChange}
      title={t("title", { product: p.name })}
      step={step === "result" ? undefined : ORDER.indexOf(step) + 1}
      steps={ORDER.length}
      stepKey={step}
      onBack={back}
      footer={footer}
      tall={step !== "result"}
    >
      {step === "amount" && (
        <>
          {p.sources.length > 1 && (
            <PickGroup
              label={t("from")}
              value={sourceId}
              onChange={setSourceId}
              options={p.sources.map((s) => ({ value: s.id, title: holdingTitle(s), end: <Amount value={s.balance} /> }))}
            />
          )}
          {p.sources.length === 0 ? (
            <Alert tone="warning" title={t("noSourceTitle", { asset: p.asset })}>
              {t("noSourceBody", { asset: p.asset })}
            </Alert>
          ) : (
            <AmountInput
              label={source ? t("amountFrom", { from: holdingTitle(source) }) : t("amount")}
              value={amount}
              onChange={setAmount}
              asset={p.asset}
              available={source?.balance}
              error={belowMinimum ? t("belowMinimum", { amount: format.money(p.minimum) }) : undefined}
              autoFocus
            />
          )}
          <div className="rounded-lg bg-surface-sunken p-4 text-body-small">
            <p>
              {t.rich("projection", {
                rate: pct.rate(p.rate),
                amount: format.money(yearly),
                b: (chunks) => <strong className="strong num">{chunks}</strong>,
              })}
            </p>
            <p className="mt-1 text-text-muted">{p.rateType === "fixed" ? t("projectionFixed") : t("projectionVariable")}</p>
          </div>
          <p className="text-body-small text-text-muted">{t("minimum", { amount: format.money(p.minimum) })}</p>
        </>
      )}

      {step === "review" && (
        <>
          <div className="grid justify-items-center gap-1 text-center">
            <span className="text-body-small text-text-muted">{t("youDeposit")}</span>
            <Amount value={value} size="lg" />
          </div>
          <KeyValues
            className="rounded-lg bg-surface-sunken p-4"
            items={[
              { label: t("into"), value: p.name },
              { label: t("from"), value: source ? holdingTitle(source) : "—" },
              { label: te("rate"), value: `${pct.rate(p.rate)} · ${te(p.rateType)}` },
              { label: te("term"), value: maturity ? t("lockedUntil", { date: format.day(maturity) }) : term(p) },
              { label: te("payout"), value: te(`payouts.${p.payout}`) },
              { label: te("withdrawal"), value: p.termDays ? te("atMaturity") : notice(p) },
              { label: te("fees"), value: p.fee },
              { label: te("provider"), value: p.provider },
            ]}
          />
          <Alert tone="warning" title={te("riskTitle")}>
            {p.riskNote}
          </Alert>
          <Checkbox checked={understood} onCheckedChange={setUnderstood} label={t(p.termDays ? "understandLocked" : "understand")} />
        </>
      )}

      {step === "identity" && <ConfirmIdentity onConfirmed={submit} busy={deposit.isPending} />}

      {step === "result" &&
        (deposit.isError ? (
          <ResultHeader tone="failed" title={t("failedTitle")}>
            {errorMessage(deposit.error)}
          </ResultHeader>
        ) : (
          <>
            <ResultHeader tone="success" title={t("doneTitle")}>
              {t("doneBody", { amount: format.money(value), product: p.name })}
            </ResultHeader>
            <KeyValues
              className="rounded-lg bg-surface-sunken p-4"
              items={[
                { label: te("rate"), value: `${pct.rate(p.rate)} · ${te(p.rateType)}` },
                deposit.data?.maturesAt
                  ? { label: te("matures"), value: format.day(deposit.data.maturesAt) }
                  : { label: te("withdrawal"), value: notice(p) },
              ]}
            />
          </>
        ))}
    </FlowPanel>
  );
}
