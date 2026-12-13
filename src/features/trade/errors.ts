"use client";

import { useTranslations } from "use-intl";
import { ApiError } from "@/lib/api/client";
import { useErrorMessage } from "@/lib/api/errors";

const TRADE_CODES = ["market_closed", "risk_not_acknowledged", "insufficient_position"] as const;

/** Trade errors first, then the shared sentences. */
export function useTradeError() {
  const t = useTranslations("trade.errors");
  const common = useErrorMessage();
  return (error: unknown) => {
    const code = error instanceof ApiError ? error.code : "";
    return (TRADE_CODES as readonly string[]).includes(code) ? t(code as (typeof TRADE_CODES)[number]) : common(error);
  };
}
