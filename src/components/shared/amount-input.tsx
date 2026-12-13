"use client";

import Decimal from "decimal.js";
import { ChevronDown } from "lucide-react";
import { useId, type ReactNode } from "react";
import { useTranslations } from "use-intl";
import { CodeMark } from "@/components/ui/primitives";
import { useFormat } from "@/lib/i18n/format";
import { getAsset, type Money } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Keeps digits and one decimal point, and no more decimals than the asset allows. */
export function cleanAmount(input: string, asset: string) {
  const max = getAsset(asset).maxDecimals;
  let s = input.replace(/[^\d.]/g, "");
  const dot = s.indexOf(".");
  if (dot >= 0) s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, "").slice(0, max);
  if (max === 0) s = s.replace(".", "");
  s = s.replace(/^0+(?=\d)/, "");
  return s;
}

interface AmountInputProps {
  label: string;
  /** The raw decimal string, e.g. "12480.5". */
  value: string;
  onChange: (value: string) => void;
  asset: string;
  /** Shown in the helper line, and used to flag amounts over the balance. */
  available?: Money;
  /** Overrides the helper line. */
  hint?: ReactNode;
  error?: ReactNode;
  /** Makes the currency pill a button, e.g. to open an account picker. */
  onAssetClick?: () => void;
  readOnly?: boolean;
  /** Mark for the pill: a flag code or chain symbol. Defaults to the asset code. */
  mark?: string;
  autoFocus?: boolean;
}

/** The centrepiece of Move money: a large amount with the currency beside it. */
export function AmountInput({ label, value, onChange, asset, available, hint, error, onAssetClick, readOnly, mark, autoFocus }: AmountInputProps) {
  const id = useId();
  const t = useTranslations("common");
  const format = useFormat();
  const over = available && value && new Decimal(value || 0).gt(available.amount);
  const problem = error ?? (over ? t("overBalance", { amount: format.money(available) }) : undefined);
  const helper = problem ?? hint ?? (available ? t("available", { amount: format.money(available) }) : undefined);

  // Group whole units as the user types, in the locale's style.
  const [whole, fraction] = value.split(".");
  const grouped = whole ? new Intl.NumberFormat(format.locale, { maximumFractionDigits: 0 }).format(BigInt(whole) as unknown as number) : value.startsWith(".") ? "0" : "";
  const display = value === "" ? "" : `${grouped}${value.includes(".") ? `.${fraction ?? ""}` : ""}`;

  const Pill = onAssetClick ? "button" : "span";
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5">
      <label htmlFor={id} className="text-body-small text-text-muted">
        {label}
      </label>
      <div
        className={cn(
          "flex items-center gap-3 rounded-lg border bg-surface px-4 py-2 transition-[border-color,box-shadow] duration-fast focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--color-accent-border)]",
          problem ? "border-negative" : "border-border-strong",
          readOnly && "bg-surface-sunken focus-within:border-border-strong focus-within:shadow-none",
        )}
      >
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={display}
          readOnly={readOnly}
          autoFocus={autoFocus}
          aria-invalid={problem ? true : undefined}
          aria-describedby={helper ? `${id}-help` : undefined}
          onChange={(e) => onChange(cleanAmount(e.target.value.replace(/,/g, ""), asset))}
          className="num w-0 min-w-0 flex-1 bg-transparent text-numeric-lg text-text outline-none placeholder:text-text-disabled"
        />
        <Pill
          type={onAssetClick ? "button" : undefined}
          onClick={onAssetClick}
          className={cn("flex h-10 shrink-0 items-center gap-2 rounded-full border border-border bg-surface-sunken ps-1 pe-3", onAssetClick && "hover:border-border-strong")}
        >
          <CodeMark code={mark ?? asset} size="sm" />
          <span className="strong">{asset}</span>
          {onAssetClick && <ChevronDown className="size-4 text-text-muted" strokeWidth={1.5} aria-hidden="true" />}
        </Pill>
      </div>
      {helper && (
        <p id={`${id}-help`} className={cn("num text-body-small", problem ? "text-negative" : "text-text-muted")}>
          {helper}
        </p>
      )}
    </div>
  );
}

/** True when the amount is a positive number within the balance. */
export function amountValid(value: string, available?: Money) {
  if (!value || !(Number(value) > 0)) return false;
  return !available || new Decimal(value).lte(available.amount);
}
