"use client";

import Decimal from "decimal.js";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { AmountInput, amountValid } from "@/components/shared/amount-input";
import { ConfirmIdentity } from "@/components/shared/confirm-identity";
import { FlowPanel } from "@/components/shared/flow-panel";
import { PickGroup } from "@/components/shared/pick";
import { ResultHeader } from "@/components/shared/result";
import { Button } from "@/components/ui/button";
import { Checkbox, Slider } from "@/components/ui/controls";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { CodeMark } from "@/components/ui/primitives";
import { useErrorMessage } from "@/lib/api/errors";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { isZero } from "@/lib/money";
import { holdingTitle, usePercent } from "../earn/shared";
import { useOpenLoan, type LoansOverview } from "./api";
import { HealthMeter } from "./health-meter";

type Step = "collateral" | "amount" | "terms" | "identity" | "result";
const ORDER: Step[] = ["collateral", "amount", "terms", "identity"];

/** New loan: choose collateral → amount with a loan-to-value slider and live health → terms → confirm it's you. */
export function NewLoanFlow({ overview, open, onOpenChange }: { overview: LoansOverview; open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations("borrow.new");
  const tb = useTranslations("borrow");
  const tc = useTranslations("common");
  const format = useFormat();
  const pct = usePercent();
  const href = useLocalePath();
  const errorMessage = useErrorMessage();
  const openLoan = useOpenLoan();

  const options = overview.collateral.filter((c) => !isZero(c.holding.balance));
  const [step, setStep] = useState<Step>("collateral");
  const [optionId, setOptionId] = useState(options[0]?.holding.id);
  const [pledge, setPledge] = useState("");
  const [amount, setAmount] = useState("");
  const [payoutId, setPayoutId] = useState(overview.payoutTo[0]?.id);
  const [understood, setUnderstood] = useState(false);

  const option = options.find((o) => o.holding.id === optionId);
  const payout = overview.payoutTo.find((h) => h.id === payoutId);
  const currency = payout?.asset ?? "USD";
  const pledgeOk = Boolean(option) && amountValid(pledge, option?.holding.balance);
  const collateralValue = option ? new Decimal(pledge || 0).mul(option.price.amount) : new Decimal(0);
  const ltv = collateralValue.isZero() ? 0 : new Decimal(amount || 0).div(collateralValue).toNumber();
  const overLimit = option ? ltv > option.maxLtv + 1e-9 : false;
  const amountOk = pledgeOk && Number(amount) > 0 && !overLimit;
  const borrow = { amount: amount || "0", asset: currency };
  const liquidationPrice = option && Number(pledge) > 0 ? { amount: new Decimal(amount || 0).div(new Decimal(pledge).mul(option.liquidationLtv)).toFixed(2), asset: "USD" } : undefined;

  /** The slider sets the loan from the collateral; typing an amount moves the slider. */
  const setFromLtv = (ratio: number, value = collateralValue) => setAmount(value.mul(ratio).toDecimalPlaces(2, Decimal.ROUND_DOWN).toString());
  const changePledge = (next: string) => {
    setPledge(next);
    if (option) setFromLtv(ltv || Math.min(0.3, option.maxLtv), new Decimal(next || 0).mul(option.price.amount));
  };

  const submit = () =>
    option && payout && openLoan.mutate({ collateralHoldingId: option.holding.id, collateralAmount: pledge, amount, toHoldingId: payout.id }, { onSettled: () => setStep("result") });

  const prev: Partial<Record<Step, Step>> = { amount: "collateral", terms: "amount", identity: "terms" };
  const footer =
    step === "collateral" ? (
      <Button variant="primary" size="lg" disabled={!option} onClick={() => setStep("amount")}>
        {tc("continue")}
      </Button>
    ) : step === "amount" ? (
      <Button variant="primary" size="lg" disabled={!amountOk || !payout} onClick={() => setStep("terms")}>
        {tc("review")}
      </Button>
    ) : step === "terms" ? (
      <Button variant="primary" size="lg" disabled={!understood} onClick={() => setStep("identity")}>
        {t("confirm", { amount: format.money(borrow) })}
      </Button>
    ) : step === "result" ? (
      openLoan.isError ? (
        <>
          <Button onClick={() => onOpenChange(false)}>{tc("close")}</Button>
          <Button variant="primary" onClick={() => (openLoan.reset(), setStep("amount"))}>
            {tc("retry")}
          </Button>
        </>
      ) : (
        <>
          <Button onClick={() => onOpenChange(false)}>{tc("done")}</Button>
          {openLoan.data && (
            <Button variant="primary" asChild>
              <Link href={href(`/borrow/${openLoan.data.loanId}`)} onClick={() => onOpenChange(false)}>
                {t("viewLoan")}
              </Link>
            </Button>
          )}
        </>
      )
    ) : undefined;

  return (
    <FlowPanel
      open={open}
      onOpenChange={onOpenChange}
      title={tb("newLoan")}
      step={step === "result" ? undefined : ORDER.indexOf(step) + 1}
      steps={ORDER.length}
      stepKey={step}
      onBack={prev[step] ? () => setStep(prev[step]!) : undefined}
      footer={footer}
      tall={step !== "result"}
    >
      {step === "collateral" && (
        <>
          <p className="text-text-muted">{t("collateralIntro")}</p>
          {options.length ? (
            <PickGroup
              label={t("collateral")}
              value={optionId}
              onChange={(id) => {
                setOptionId(id);
                setPledge("");
                setAmount("");
              }}
              options={options.map((o) => ({
                value: o.holding.id,
                lead: <CodeMark code={o.asset} />,
                title: tb("collateralName", { asset: o.asset }),
                detail: tb("inWallet", { amount: format.money(o.holding.balance), wallet: holdingTitle(o.holding) }),
                end: (
                  <span className="grid text-body-small">
                    <span className="num strong">{tb("upTo", { amount: format.money(o.maxBorrow) })}</span>
                    <span className="num text-text-muted">{tb("termsLine", { ltv: pct.whole(o.maxLtv), apr: pct.rate(o.apr) })}</span>
                  </span>
                ),
              }))}
            />
          ) : (
            <Alert tone="warning" title={t("noCollateralTitle")}>
              {t("noCollateralBody")}
            </Alert>
          )}
        </>
      )}

      {step === "amount" && option && (
        <>
          <AmountInput label={t("pledge")} value={pledge} onChange={changePledge} asset={option.asset} available={option.holding.balance} autoFocus />
          <Button variant="ghost" size="sm" className="-mt-3 justify-self-start" onClick={() => changePledge(option.holding.balance.amount)}>
            {t("pledgeAll")}
          </Button>

          <AmountInput
            label={t("borrow")}
            value={amount}
            onChange={setAmount}
            asset={currency}
            readOnly={!pledgeOk}
            error={overLimit ? t("overLimit", { ltv: pct.whole(option.maxLtv), asset: option.asset }) : undefined}
            hint={pledgeOk ? t("canBorrow", { amount: format.money({ amount: collateralValue.mul(option.maxLtv).toFixed(2), asset: currency }) }) : t("pledgeFirst")}
          />

          {pledgeOk && (
            <div className="grid gap-4 rounded-lg border border-border p-4">
              <div className="grid gap-2">
                <div className="flex justify-between text-body-small">
                  <span className="text-text-muted">{t("ltvSlider")}</span>
                  <span className="strong num">{pct.whole(ltv)}</span>
                </div>
                <Slider label={t("ltvSlider")} value={Math.min(ltv, option.maxLtv)} min={0} max={option.maxLtv} step={0.01} onValueChange={(v) => setFromLtv(v)} />
                <div className="num flex justify-between text-caption text-text-muted">
                  <span>0%</span>
                  <span>{t("maxLtv", { ltv: pct.whole(option.maxLtv) })}</span>
                </div>
              </div>
              <HealthMeter ltv={ltv} thresholds={option} />
              {liquidationPrice && Number(amount) > 0 && (
                <p className="num text-body-small text-text-muted">{t("liquidationPrice", { asset: option.asset, price: format.money(liquidationPrice), now: format.money(option.price) })}</p>
              )}
            </div>
          )}

          <PickGroup
            label={t("payTo")}
            value={payoutId}
            onChange={setPayoutId}
            options={overview.payoutTo.map((h) => ({ value: h.id, lead: <CodeMark code={h.asset} />, title: holdingTitle(h), detail: h.asset }))}
          />
        </>
      )}

      {step === "terms" && option && payout && (
        <>
          <div className="grid justify-items-center gap-1 text-center">
            <span className="text-body-small text-text-muted">{t("youBorrow")}</span>
            <Amount value={borrow} size="lg" />
          </div>
          <KeyValues
            className="rounded-lg bg-surface-sunken p-4"
            items={[
              { label: t("payTo"), value: holdingTitle(payout) },
              { label: t("collateral"), value: format.money({ amount: pledge, asset: option.asset }) },
              { label: tb("ltvLabel"), value: pct.whole(ltv) },
              { label: tb("rate"), value: t("rateValue", { apr: pct.rate(option.apr) }) },
              { label: t("interest"), value: t("interestValue") },
              { label: t("term"), value: t("termValue") },
              { label: tb("liquidationPriceLabel"), value: liquidationPrice ? format.money(liquidationPrice) : "—" },
              { label: tb("lender"), value: option.provider },
            ]}
          />
          <Alert tone="warning" title={t("riskTitle", { ltv: pct.whole(option.liquidationLtv) })}>
            {t("riskBody", { asset: option.asset, caution: pct.whole(option.cautionLtv) })}
          </Alert>
          <Checkbox checked={understood} onCheckedChange={setUnderstood} label={t("understand")} />
        </>
      )}

      {step === "identity" && <ConfirmIdentity onConfirmed={submit} busy={openLoan.isPending} />}

      {step === "result" &&
        (openLoan.isError ? (
          <ResultHeader tone="failed" title={t("failedTitle")}>
            {errorMessage(openLoan.error)}
          </ResultHeader>
        ) : (
          <ResultHeader tone="success" title={t("doneTitle")}>
            {t("doneBody", { amount: format.money(borrow), to: payout ? holdingTitle(payout) : "", ltv: pct.whole(ltv) })}
          </ResultHeader>
        ))}
    </FlowPanel>
  );
}
