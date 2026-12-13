"use client";

import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { AmountInput, amountValid } from "@/components/shared/amount-input";
import { FlowPanel } from "@/components/shared/flow-panel";
import { PickGroup } from "@/components/shared/pick";
import { ResultHeader } from "@/components/shared/result";
import { Button } from "@/components/ui/button";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { useErrorMessage } from "@/lib/api/errors";
import { useFormat } from "@/lib/i18n/format";
import { useRedeem, type Position } from "./api";
import { holdingTitle, useNotice } from "./shared";

type Step = "amount" | "review" | "result";

/** Take money out of a position, back to one of the business's own accounts. No identity step: it stays with you. */
export function RedeemFlow({ position: pos, open, onOpenChange }: { position: Position; open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations("earn.redeemFlow");
  const te = useTranslations("earn");
  const tc = useTranslations("common");
  const format = useFormat();
  const notice = useNotice();
  const errorMessage = useErrorMessage();
  const redeem = useRedeem();
  const p = pos.product;

  const [step, setStep] = useState<Step>("amount");
  const [toId, setToId] = useState(pos.sources[0]?.id);
  const [amount, setAmount] = useState("");
  const to = pos.sources.find((s) => s.id === toId);
  const value = { amount: amount || "0", asset: p.asset };
  const valid = amountValid(amount, pos.value) && Boolean(to);
  const waits = p.noticeDays > 0;

  const submit = () => to && redeem.mutate({ positionId: pos.id, toHoldingId: to.id, amount }, { onSettled: () => setStep("result") });

  const footer =
    step === "amount" ? (
      <Button variant="primary" size="lg" disabled={!valid} onClick={() => setStep("review")}>
        {tc("review")}
      </Button>
    ) : step === "review" ? (
      <Button variant="primary" size="lg" loading={redeem.isPending} onClick={submit}>
        {t("confirm", { amount: format.money(value) })}
      </Button>
    ) : redeem.isError ? (
      <>
        <Button onClick={() => onOpenChange(false)}>{tc("close")}</Button>
        <Button variant="primary" onClick={() => (redeem.reset(), setStep("amount"))}>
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
      title={t("title", { product: p.name })}
      step={step === "result" ? undefined : step === "amount" ? 1 : 2}
      steps={2}
      stepKey={step}
      onBack={step === "review" ? () => setStep("amount") : undefined}
      footer={footer}
      tall={step !== "result"}
    >
      {step === "amount" && (
        <>
          <AmountInput
            label={t("amount")}
            value={amount}
            onChange={setAmount}
            asset={p.asset}
            available={pos.value}
            hint={t("inPosition", { amount: format.money(pos.value) })}
            autoFocus
          />
          <Button variant="ghost" size="sm" className="-mt-3 justify-self-start" onClick={() => setAmount(pos.value.amount)}>
            {t("all")}
          </Button>
          {pos.sources.length > 1 ? (
            <PickGroup
              label={t("to")}
              value={toId}
              onChange={setToId}
              options={pos.sources.map((s) => ({ value: s.id, title: holdingTitle(s), detail: s.place, end: <Amount value={s.balance} /> }))}
            />
          ) : (
            to && <KeyValues items={[{ label: t("to"), value: holdingTitle(to) }]} />
          )}
          {waits && <Alert title={t("noticeTitle", { when: notice(p) })}>{p.withdrawal}</Alert>}
        </>
      )}

      {step === "review" && (
        <>
          <div className="grid justify-items-center gap-1 text-center">
            <span className="text-body-small text-text-muted">{t("youRedeem")}</span>
            <Amount value={value} size="lg" />
          </div>
          <KeyValues
            className="rounded-lg bg-surface-sunken p-4"
            items={[
              { label: t("from"), value: p.name },
              { label: t("to"), value: to ? holdingTitle(to) : "—" },
              { label: tc("quote.arrives"), value: notice(p) },
              { label: te("fees"), value: t("noFee") },
            ]}
          />
          {waits && <p className="text-body-small text-text-muted">{t("stopsEarning")}</p>}
        </>
      )}

      {step === "result" &&
        (redeem.isError ? (
          <ResultHeader tone="failed" title={t("failedTitle")}>
            {errorMessage(redeem.error)}
          </ResultHeader>
        ) : waits ? (
          <ResultHeader tone="pending" title={t("onItsWayTitle")}>
            {t("onItsWayBody", { amount: format.money(value), date: redeem.data ? format.day(redeem.data.availableAt) : "" })}
          </ResultHeader>
        ) : (
          <ResultHeader tone="success" title={t("doneTitle")}>
            {t("doneBody", { amount: format.money(value), to: to ? holdingTitle(to) : "" })}
          </ResultHeader>
        ))}
    </FlowPanel>
  );
}
