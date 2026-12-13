"use client";

import Decimal from "decimal.js";
import { ArrowLeftRight, ChevronRight } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { useTranslations } from "use-intl";
import { CodeMark } from "@/components/ui/primitives";
import { AmountInput } from "@/components/shared/amount-input";
import { PickCard } from "@/components/shared/pick";
import type { Holding, Rates } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { getAsset, type Money } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Flag code for a currency (placeholder art), the ticker for crypto. */
export const markOf = (h: Pick<Holding, "kind" | "asset">) => (h.kind === "cash" ? h.asset.slice(0, 2) : h.asset);

/** "Operating · USD" for cash, "USDC · Treasury wallet" for crypto. */
export const labelOf = (h: Holding) => (h.kind === "cash" ? `${h.name} · ${h.asset}` : `${h.asset} · ${h.place.split(" · ")[0]}`);

/** ETH and APT move with the market; currencies and stablecoins don't. */
export const isVolatile = (asset: string) => getAsset(asset).kind === "crypto";
export const isCrypto = (asset: string) => getAsset(asset).kind !== "fiat";

/** Reporting-currency value of an amount, using the rates feed. */
export const valueIn = (amount: Money, rates: Rates | undefined) => new Decimal(amount.amount || 0).mul(rates?.[amount.asset] ?? 1);

/**
 * "1 ETH = US$2,857.21": always quotes the dearer unit first so the figure is readable.
 * `rate` is units of `to` per unit of `from`.
 */
export function useRateLine() {
  const t = useTranslations("move");
  const format = useFormat();
  return (from: string, to: string, rate: string | undefined) => {
    if (!rate || Number(rate) === 0) return "—";
    let r = new Decimal(rate);
    let [a, b] = [from, to];
    if (r.lt(1)) {
      [a, b] = [to, from];
      r = new Decimal(1).div(r);
    }
    const places = getAsset(b).kind !== "crypto" && r.gte(100) ? 2 : 4;
    const n = new Intl.NumberFormat(format.locale, { minimumFractionDigits: places, maximumFractionDigits: places }).format(r.toDecimalPlaces(places).toNumber());
    const prefix = getAsset(b).prefix;
    return t("rateLine", { from: a, to: prefix ? `${prefix}${n}` : `${n} ${b}` });
  };
}

/** Units of `to` per unit of `from` from the rates feed, shown before there's a quote. */
export const indicativeRate = (from: string, to: string, rates: Rates | undefined) =>
  rates?.[from] && rates?.[to] ? new Decimal(rates[from]).div(rates[to]).toString() : undefined;

/** Fee rates such as 0.25 %, which need two decimals ("0.3 %" would overstate them). */
export function useFeeRate() {
  const format = useFormat();
  return (ratio: number) => new Intl.NumberFormat(format.locale, { style: "percent", maximumFractionDigits: 2 }).format(ratio);
}

/** The holding as a radio card: mark, name, and balance on the second line. */
export function HoldingOption({ holding, checked, onSelect, end }: { holding: Holding; checked: boolean; onSelect: () => void; end?: ReactNode }) {
  const format = useFormat();
  return (
    <PickCard
      checked={checked}
      onSelect={onSelect}
      lead={<CodeMark code={markOf(holding)} />}
      title={holding.kind === "cash" ? `${holding.name} · ${holding.asset}` : holding.asset}
      detail={<span className="num">{holding.kind === "cash" ? format.money(holding.balance) : `${holding.place.split(" · ")[0]} · ${format.money(holding.balance)}`}</span>}
      end={end}
    />
  );
}

/** Holdings as radio cards, grouped under "Cash accounts" and "Crypto wallets". */
export function HoldingGroups({ holdings, value, onChange, label }: { holdings: Holding[]; value?: string; onChange: (id: string) => void; label: string }) {
  const t = useTranslations("move");
  const cash = holdings.filter((h) => h.kind === "cash");
  const crypto = holdings.filter((h) => h.kind === "crypto");
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-[minmax(0,1fr)] gap-2">
      {cash.length > 0 && <p className="text-caption text-text-muted">{t("cashAccounts")}</p>}
      {cash.map((h) => (
        <HoldingOption key={h.id} holding={h} checked={h.id === value} onSelect={() => onChange(h.id)} />
      ))}
      {crypto.length > 0 && <p className={cn("text-caption text-text-muted", cash.length > 0 && "mt-2")}>{t("cryptoWallets")}</p>}
      {crypto.map((h) => (
        <HoldingOption key={h.id} holding={h} checked={h.id === value} onSelect={() => onChange(h.id)} />
      ))}
    </div>
  );
}

/** The single "From" row with its available balance; tapping it opens the full list. */
export function SourceRow({ holding, onChange, changeLabel }: { holding: Holding; onChange?: () => void; changeLabel: string }) {
  const t = useTranslations("move");
  const format = useFormat();
  const Tag = onChange ? "button" : "div";
  return (
    <Tag
      type={onChange ? "button" : undefined}
      onClick={onChange}
      className={cn("flex min-h-16 w-full items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-start", onChange && "transition-colors duration-fast hover:border-border-strong")}
    >
      <CodeMark code={markOf(holding)} />
      <span className="min-w-0 flex-1">
        <span className="strong block truncate">{labelOf(holding)}</span>
        <span className="num block truncate text-body-small text-text-muted">{t("availableShort", { amount: format.money(holding.balance) })}</span>
      </span>
      {onChange && (
        <span className="flex items-center gap-1 text-body-small font-medium text-accent-text">
          {changeLabel}
          <ChevronRight className="size-4" strokeWidth={1.5} aria-hidden="true" />
        </span>
      )}
    </Tag>
  );
}

/** The quiet line between two linked amount inputs. */
export function RateDivider({ children }: { children: ReactNode }) {
  return (
    <p className="num flex items-center justify-center gap-2 text-body-small text-text-muted">
      <ArrowLeftRight className="size-4" strokeWidth={1.5} aria-hidden="true" />
      {children}
    </p>
  );
}

/** A section title inside a flow step. */
export function StepHeading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-3">
      <h3 className="strong text-body-small">{children}</h3>
      {action}
    </div>
  );
}

/** The one plain sentence at the top of every Review step. */
export function Summary({ children }: { children: ReactNode }) {
  return <p className="text-body-large [&_b]:strong [&_b]:num">{children}</p>;
}

/* ------------------------------------------------------------------ drafts */

/** Flow drafts live in sessionStorage, so closing a flow and reopening it resumes where it was. */
export const drafts = {
  read<T>(key: string): T | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = sessionStorage.getItem(`vt-move-draft:${key}`);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  },
  write(key: string, value: unknown) {
    try {
      sessionStorage.setItem(`vt-move-draft:${key}`, JSON.stringify(value));
    } catch {
      // Storage full or blocked: the draft is a convenience, so carry on without it.
    }
  },
  clear(key: string) {
    try {
      sessionStorage.removeItem(`vt-move-draft:${key}`);
    } catch {
      // Nothing to clear.
    }
  },
};

/**
 * AmountInput, held to the panel's width. Its own grid track otherwise grows to the
 * input's intrinsic width and pushes the currency pill out of view.
 */
export function AmountField(props: ComponentProps<typeof AmountInput>) {
  return (
    <div className="grid min-w-0 [&>div]:grid-cols-[minmax(0,1fr)]">
      <AmountInput {...props} />
    </div>
  );
}
