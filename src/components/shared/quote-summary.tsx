"use client";

import { Clock } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "use-intl";
import type { Quote } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** A sunken well of label and value pairs, ending with the quiet expiry indicator. */
export function QuoteSummary({ rows, quote, priceMoves }: { rows: { label: ReactNode; value: ReactNode }[]; quote?: Quote; priceMoves?: boolean }) {
  return (
    <div className="grid gap-3 rounded-lg bg-surface-sunken p-4 text-body-small">
      <dl className="grid gap-3">
        {rows.map((r, i) => (
          <div key={i} className="flex justify-between gap-4">
            <dt className="text-text-muted">{r.label}</dt>
            <dd className="strong num text-end transition-opacity duration-base">{r.value}</dd>
          </div>
        ))}
      </dl>
      {quote && <ExpiryBar expiresAt={quote.expiresAt} priceMoves={priceMoves} key={quote.id} />}
    </div>
  );
}

/** A 2 px bar that shrinks to the quote's expiry. Turns amber only in the last 5 seconds. */
export function ExpiryBar({ expiresAt, priceMoves }: { expiresAt: string; priceMoves?: boolean }) {
  const t = useTranslations("common.quote");
  const [now, setNow] = useState(() => Date.now());
  const [start] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const end = Date.parse(expiresAt);
  const left = Math.max(0, Math.round((end - now) / 1000));
  const total = Math.max(1, end - start);
  const ending = left <= 5;
  return (
    <div className="grid gap-1.5">
      <p className={cn("flex items-center gap-1.5 text-caption", ending ? "text-warning" : "text-text-muted")}>
        <Clock className="size-[14px]" strokeWidth={1.5} aria-hidden="true" />
        {left === 0 ? t("refreshing") : priceMoves ? t("priceHeld", { seconds: left }) : t("rateHeld")}
      </p>
      <div className="h-0.5 overflow-hidden rounded-full bg-border" aria-hidden="true">
        <i className={cn("block h-full transition-[width] duration-1000 ease-linear", ending ? "bg-warning-solid" : "bg-accent")} style={{ width: `${Math.max(0, ((end - now) / total) * 100)}%` }} />
      </div>
    </div>
  );
}
