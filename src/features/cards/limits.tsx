"use client";

import Decimal from "decimal.js";
import { useTranslations } from "use-intl";
import { AmountInput, cleanAmount } from "@/components/shared/amount-input";
import { TextField } from "@/components/ui/field";

/** Monthly and per-payment limits, shared by the issue flow and the Edit limits dialog. */
export function LimitFields({ monthly, perPayment, onMonthly, onPerPayment }: { monthly: string; perPayment: string; onMonthly: (v: string) => void; onPerPayment: (v: string) => void }) {
  const t = useTranslations("cards.limits");
  const tooHigh = limitsProblem(monthly, perPayment) === "perPayment" && Number(perPayment) > 0;
  return (
    <>
      {/* The width reset stops the large input from stretching the panel. */}
      <div className="grid grid-cols-[minmax(0,1fr)] [&_input]:w-0">
        <AmountInput label={t("monthly")} value={monthly} onChange={onMonthly} asset="USD" mark="US" hint={t("resetsHint")} autoFocus />
      </div>
      <TextField
        label={t("perPayment")}
        inputMode="decimal"
        autoComplete="off"
        className="num"
        hint={t("perPaymentHint")}
        value={perPayment}
        onChange={(e) => onPerPayment(cleanAmount(e.target.value.replace(/,/g, ""), "USD"))}
        error={tooHigh ? t("perPaymentTooHigh") : undefined}
      />
    </>
  );
}

/** Which limit, if any, is wrong. */
export function limitsProblem(monthly: string, perPayment: string): "monthly" | "perPayment" | null {
  if (!(Number(monthly) > 0)) return "monthly";
  if (!(Number(perPayment) > 0)) return "perPayment";
  return new Decimal(perPayment).gt(monthly) ? "perPayment" : null;
}
