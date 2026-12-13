"use client";

import { useTranslations } from "use-intl";
import { ApiError } from "./client";

const KNOWN = ["insufficient_funds", "invalid_amount", "forbidden", "not_found", "network", "not_pending", "invalid_code", "not_cancellable", "invalid_currency", "already_open"] as const;

/** Turns an API error into a sentence that says what happened and what to do. */
export function useErrorMessage() {
  const t = useTranslations("states.errors");
  return (error: unknown) => {
    const code = error instanceof ApiError ? error.code : "unknown";
    return (KNOWN as readonly string[]).includes(code) ? t(code as (typeof KNOWN)[number]) : t("unknown");
  };
}
