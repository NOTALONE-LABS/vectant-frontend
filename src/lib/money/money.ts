import Decimal from "decimal.js";
import { getAsset } from "./assets";

/** An amount as it crosses the API: a decimal string and an asset code. Never a float. */
export interface Money {
  amount: string;
  asset: string;
}

export const money = (amount: string | number, asset: string): Money => ({
  amount: new Decimal(amount).toString(),
  asset,
});

export const isNegative = (m: Money) => new Decimal(m.amount).isNegative();
export const isZero = (m: Money) => new Decimal(m.amount).isZero();
export const negate = (m: Money): Money => ({ ...m, amount: new Decimal(m.amount).neg().toString() });

export function add(a: Money, b: Money): Money {
  if (a.asset !== b.asset) throw new Error(`Cannot add ${a.asset} and ${b.asset}`);
  return { asset: a.asset, amount: new Decimal(a.amount).plus(b.amount).toString() };
}

export type SignDisplay = "auto" | "always" | "never";

export interface MoneyParts {
  /** "−", "+" or "". The minus is U+2212, never a hyphen. */
  sign: string;
  /** Currency prefix such as "US$", or "". */
  prefix: string;
  /** Grouped whole units. */
  whole: string;
  /** Decimal separator and decimals, or "". */
  fraction: string;
  /** " ETH" for assets without a prefix, or "". */
  suffix: string;
}

const MINUS = "−";

export function moneyParts(m: Money, locale: string, sign: SignDisplay = "auto"): MoneyParts {
  const asset = getAsset(m.asset);
  const value = new Decimal(m.amount);
  const fixed = value.abs().toFixed(asset.decimals);
  const parts = new Intl.NumberFormat(locale, {
    minimumFractionDigits: asset.decimals,
    maximumFractionDigits: asset.decimals,
  }).formatToParts(fixed as unknown as number);

  let whole = "";
  let fraction = "";
  for (const part of parts) {
    if (part.type === "decimal" || part.type === "fraction") fraction += part.value;
    else whole += part.value;
  }

  const negative = value.isNegative() && !value.isZero();
  const signText = sign === "never" ? "" : negative ? MINUS : sign === "always" && !value.isZero() ? "+" : "";

  return {
    sign: signText,
    prefix: asset.prefix ?? "",
    whole,
    fraction,
    suffix: asset.prefix ? "" : ` ${asset.code}`,
  };
}

export function formatMoney(m: Money, locale: string, sign: SignDisplay = "auto"): string {
  const p = moneyParts(m, locale, sign);
  return `${p.sign}${p.prefix}${p.whole}${p.fraction}${p.suffix}`;
}
