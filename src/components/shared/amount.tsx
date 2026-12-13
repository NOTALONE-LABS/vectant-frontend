"use client";

import type { Money, SignDisplay } from "@/lib/money";
import { useFormat } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";

const sizes = {
  xl: "text-numeric-lg md:text-numeric-xl",
  lg: "text-numeric-lg",
  md: "text-[17px] leading-[var(--text-numeric-md-line)] font-[var(--text-numeric-md-weight)] md:text-numeric-md",
  inline: "strong",
} as const;

interface AmountProps {
  value: Money;
  size?: keyof typeof sizes;
  sign?: SignDisplay;
  /** Money in: green, and always shown with a plus sign. */
  incoming?: boolean;
  /** Lets the decimals sit back so whole units lead. */
  mutedFraction?: boolean;
  className?: string;
}

/** The one way amounts are rendered: tabular figures, true minus, locale grouping. */
export function Amount({ value, size = "inline", sign, incoming, mutedFraction = size !== "inline", className }: AmountProps) {
  const format = useFormat();
  const p = format.moneyParts(value, sign ?? (incoming ? "always" : "auto"));
  return (
    <span className={cn("num whitespace-nowrap", sizes[size], incoming && "text-positive", className)}>
      {p.sign}
      {p.prefix}
      {p.whole}
      {mutedFraction ? <span className="text-text-muted">{p.fraction}{p.suffix}</span> : <>{p.fraction}{p.suffix}</>}
    </span>
  );
}
