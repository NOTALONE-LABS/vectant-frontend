"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale } from "use-intl";
import { api } from "./client";
import type { AttentionItem, BalanceSummary, CashAccount, Cashflow, CashflowPeriod, Listed, Me, Transaction, Wallet } from "./types";

/** Query keys include the locale because the API localises names it returns. */
function useLocalised<T>(key: readonly unknown[], path: string) {
  const locale = useLocale();
  return useQuery({ queryKey: [...key, locale], queryFn: () => api.get<T>(path) });
}

export const useMe = () => useLocalised<Me>(["me"], "/me");
export const useBalanceSummary = () => useLocalised<BalanceSummary>(["balances", "summary"], "/balances/summary");
export const useCashflow = (period: CashflowPeriod) =>
  useLocalised<Cashflow>(["cashflow", period], `/cashflow?period=${period}`);
export const useAttention = () => useLocalised<{ items: AttentionItem[] }>(["attention"], "/attention");
export const useRecentTransactions = (limit: number) =>
  useLocalised<{ items: Transaction[] }>(["transactions", "recent", limit], `/transactions?limit=${limit}`);
export const useCashAccounts = () => useLocalised<Listed<CashAccount>>(["accounts"], "/accounts");
export const useWallets = () => useLocalised<Listed<Wallet>>(["wallets"], "/wallets");
