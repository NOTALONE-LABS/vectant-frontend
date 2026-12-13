"use client";

import Decimal from "decimal.js";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { AmountInput, amountValid } from "@/components/shared/amount-input";
import { FlowPanel } from "@/components/shared/flow-panel";
import { PickGroup } from "@/components/shared/pick";
import { ResultHeader } from "@/components/shared/result";
import { Button } from "@/components/ui/button";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { CodeMark } from "@/components/ui/primitives";
import type { Holding } from "@/lib/api/types";
import { useErrorMessage } from "@/lib/api/errors";
import { useFormat } from "@/lib/i18n/format";
import type { Money } from "@/lib/money";
import { holdingTitle, usePercent } from "../earn/shared";
import { healthOf, useAddCollateral, useRepay, type Loan } from "./api";
import { HealthChip, HealthMeter } from "./health-meter";

type Step = "amount" | "review" | "result";
type Props = { loan: Loan; sources: Holding[]; open: boolean; onOpenChange: (open: boolean) => void };

/** Pay back some or all of a loan. Repaying in full releases the collateral to its wallet. */
export function RepayFlow({ loan, sources, open, onOpenChange }: Props) {
  const t = useTranslations("borrow.repay");
  const tb = useTranslations("borrow");
  const format = useFormat();
  const pct = usePercent();
  const repay = useRepay(loan.id);
  const [fromId, setFromId] = useState(sources.find((s) => s.asset === loan.currency)?.id ?? sources[0]?.id);
  const [amount, setAmount] = useState("");
  const from = sources.find((s) => s.id === fromId);
  const capped = Decimal.min(amount || 0, loan.outstanding.amount);
  const full = amount !== "" && capped.eq(loan.outstanding.amount);
  const after = new Decimal(loan.outstanding.amount).minus(capped);
  const ltvAfter = full ? 0 : after.div(loan.collateral.value.amount).toNumber();
  const over = amount !== "" && new Decimal(amount).gt(loan.outstanding.amount);
  const valid = amountValid(amount, from?.balance) && !over;
  const value = { amount: amount || "0", asset: from?.asset ?? loan.currency };

  return (
    <AdjustFlow
      title={t("title")}
      open={open}
      onOpenChange={onOpenChange}
      valid={valid}
      pending={repay.isPending}
      error={repay.isError ? repay.error : undefined}
      onSubmit={(next) => from && repay.mutate({ fromHoldingId: from.id, amount }, { onSettled: next })}
      onRetry={() => repay.reset()}
      confirmLabel={t("confirm", { amount: format.money(value) })}
      amountStep={
        <>
          {sources.length > 1 && (
            <PickGroup
              label={t("from")}
              value={fromId}
              onChange={setFromId}
              options={sources.map((s) => ({ value: s.id, lead: <CodeMark code={s.asset} />, title: holdingTitle(s), end: <Amount value={s.balance} /> }))}
            />
          )}
          <AmountInput
            label={t("amount")}
            value={amount}
            onChange={setAmount}
            asset={from?.asset ?? loan.currency}
            available={from?.balance}
            error={over ? t("overOutstanding", { amount: format.money(loan.outstanding) }) : undefined}
            autoFocus
          />
          <Button variant="ghost" size="sm" className="-mt-3 justify-self-start" onClick={() => setAmount(loan.outstanding.amount)}>
            {t("inFull", { amount: format.money(loan.outstanding) })}
          </Button>
          {Number(amount) > 0 && !over && <After loan={loan} ltv={ltvAfter} closed={full} />}
        </>
      }
      reviewStep={
        <>
          <Headline label={t("youRepay")} value={value} />
          <KeyValues
            className="rounded-lg bg-surface-sunken p-4"
            items={[
              { label: t("from"), value: from ? holdingTitle(from) : "—" },
              { label: t("owedAfter"), value: format.money({ amount: after.toString(), asset: loan.currency }) },
              { label: tb("ltvLabel"), value: full ? "—" : `${pct.whole(loan.ltv)} → ${pct.whole(ltvAfter)}` },
            ]}
          />
          {full && <Alert tone="positive" title={t("releaseTitle")}>{t("releaseBody", { amount: format.money(loan.collateral.amount) })}</Alert>}
        </>
      }
      result={
        repay.data?.closed ? (
          <ResultHeader tone="success" title={t("closedTitle")}>
            {t("closedBody", { amount: format.money(loan.collateral.amount) })}
          </ResultHeader>
        ) : (
          <ResultHeader tone="success" title={t("doneTitle")}>
            {t("doneBody", { amount: format.money(value) })}
          </ResultHeader>
        )
      }
    />
  );
}

/** Pledge more of the same asset to bring the loan-to-value down. */
export function AddCollateralFlow({ loan, sources, open, onOpenChange }: Props) {
  const t = useTranslations("borrow.topUp");
  const tb = useTranslations("borrow");
  const format = useFormat();
  const pct = usePercent();
  const add = useAddCollateral(loan.id);
  const [fromId, setFromId] = useState(sources[0]?.id);
  const [amount, setAmount] = useState("");
  const from = sources.find((s) => s.id === fromId);
  const valid = amountValid(amount, from?.balance);
  const value = { amount: amount || "0", asset: loan.collateral.asset };
  const newValue = new Decimal(loan.collateral.amount.amount).plus(amount || 0).mul(loan.collateral.price.amount);
  const ltvAfter = newValue.isZero() ? 0 : new Decimal(loan.outstanding.amount).div(newValue).toNumber();
  // Enough to reach "healthy", rounded up so it clears the line.
  const toHealthy = new Decimal(loan.outstanding.amount).div(loan.cautionLtv - 0.005).div(loan.collateral.price.amount).minus(loan.collateral.amount.amount);

  return (
    <AdjustFlow
      title={t("title")}
      open={open}
      onOpenChange={onOpenChange}
      valid={valid}
      pending={add.isPending}
      error={add.isError ? add.error : undefined}
      onSubmit={(next) => from && add.mutate({ fromHoldingId: from.id, amount }, { onSettled: next })}
      onRetry={() => add.reset()}
      confirmLabel={t("confirm", { amount: format.money(value) })}
      amountStep={
        <>
          {sources.length > 1 && (
            <PickGroup label={t("from")} value={fromId} onChange={setFromId} options={sources.map((s) => ({ value: s.id, title: holdingTitle(s), end: <Amount value={s.balance} /> }))} />
          )}
          {sources.length === 0 ? (
            <Alert tone="warning" title={t("noneTitle", { asset: loan.collateral.asset })}>
              {t("noneBody", { asset: loan.collateral.asset })}
            </Alert>
          ) : (
            <AmountInput
              label={from ? t("amountFrom", { from: holdingTitle(from) }) : t("amount")}
              value={amount}
              onChange={setAmount}
              asset={loan.collateral.asset}
              available={from?.balance}
              autoFocus
            />
          )}
          {loan.health !== "healthy" && toHealthy.gt(0) && from && (
            <Button
              variant="ghost"
              size="sm"
              className="-mt-3 justify-self-start"
              onClick={() => setAmount(Decimal.min(toHealthy.toDecimalPlaces(4, Decimal.ROUND_UP), from.balance.amount).toString())}
            >
              {t("suggest", { amount: format.money({ amount: toHealthy.toDecimalPlaces(4, Decimal.ROUND_UP).toString(), asset: loan.collateral.asset }), ltv: pct.whole(loan.cautionLtv) })}
            </Button>
          )}
          {Number(amount) > 0 && <After loan={loan} ltv={ltvAfter} />}
        </>
      }
      reviewStep={
        <>
          <Headline label={t("youAdd")} value={value} />
          <KeyValues
            className="rounded-lg bg-surface-sunken p-4"
            items={[
              { label: t("from"), value: from ? holdingTitle(from) : "—" },
              { label: t("pledgedAfter"), value: format.money({ amount: new Decimal(loan.collateral.amount.amount).plus(amount || 0).toString(), asset: loan.collateral.asset }) },
              { label: tb("ltvLabel"), value: `${pct.whole(loan.ltv)} → ${pct.whole(ltvAfter)}` },
            ]}
          />
          <p className="text-body-small text-text-muted">{t("reviewNote")}</p>
        </>
      }
      result={
        <ResultHeader tone="success" title={t("doneTitle")}>
          {t("doneBody", { ltv: pct.whole(add.data?.ltv ?? ltvAfter) })}
        </ResultHeader>
      }
    />
  );
}

/* ---------------------------------------------------------------- shared pieces */

function Headline({ label, value }: { label: string; value: Money }) {
  return (
    <div className="grid justify-items-center gap-1 text-center">
      <span className="text-body-small text-text-muted">{label}</span>
      <Amount value={value} size="lg" />
    </div>
  );
}

/** The loan's health once this change goes through. */
function After({ loan, ltv, closed }: { loan: Loan; ltv: number; closed?: boolean }) {
  const t = useTranslations("borrow");
  if (closed) return null;
  return (
    <div className="grid gap-3 rounded-lg border border-border p-4">
      <div className="flex items-center justify-between gap-3 text-body-small">
        <span className="text-text-muted">{t("afterThis")}</span>
        <HealthChip health={healthOf(ltv, loan)} ltv={ltv} />
      </div>
      <HealthMeter ltv={ltv} thresholds={loan} compact />
    </div>
  );
}

interface AdjustFlowProps {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  valid: boolean;
  pending: boolean;
  error?: unknown;
  onSubmit: (next: () => void) => void;
  onRetry: () => void;
  confirmLabel: string;
  amountStep: React.ReactNode;
  reviewStep: React.ReactNode;
  result: React.ReactNode;
}

/** Amount → review → result. No identity step: the money stays between the business and its own loan. */
function AdjustFlow({ title, open, onOpenChange, valid, pending, error, onSubmit, onRetry, confirmLabel, amountStep, reviewStep, result }: AdjustFlowProps) {
  const tc = useTranslations("common");
  const tb = useTranslations("borrow");
  const errorMessage = useErrorMessage();
  const [step, setStep] = useState<Step>("amount");

  const footer =
    step === "amount" ? (
      <Button variant="primary" size="lg" disabled={!valid} onClick={() => setStep("review")}>
        {tc("review")}
      </Button>
    ) : step === "review" ? (
      <Button variant="primary" size="lg" loading={pending} onClick={() => onSubmit(() => setStep("result"))}>
        {confirmLabel}
      </Button>
    ) : error ? (
      <>
        <Button onClick={() => onOpenChange(false)}>{tc("close")}</Button>
        <Button variant="primary" onClick={() => (onRetry(), setStep("amount"))}>
          {tc("retry")}
        </Button>
      </>
    ) : (
      <Button variant="primary" size="lg" onClick={() => onOpenChange(false)}>
        {tc("done")}
      </Button>
    );

  return (
    <FlowPanel
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      step={step === "result" ? undefined : step === "amount" ? 1 : 2}
      steps={2}
      stepKey={step}
      onBack={step === "review" ? () => setStep("amount") : undefined}
      footer={footer}
      tall={step !== "result"}
    >
      {step === "amount" && amountStep}
      {step === "review" && reviewStep}
      {step === "result" &&
        (error ? (
          <ResultHeader tone="failed" title={tb("failedTitle")}>
            {errorMessage(error)}
          </ResultHeader>
        ) : (
          result
        ))}
    </FlowPanel>
  );
}
