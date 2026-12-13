"use client";

import { api } from "@/lib/api/client";
import { useApiMutation, useApiQuery } from "@/lib/api/queries";
import type { Holding } from "@/lib/api/types";
import type { Money } from "@/lib/money";

export type Health = "healthy" | "caution" | "at_risk";

/** Where the warnings and liquidation sit for one collateral asset. Ratios, e.g. 0.85. */
export interface Thresholds {
  maxLtv: number;
  cautionLtv: number;
  atRiskLtv: number;
  liquidationLtv: number;
}

export interface LoanEvent {
  id: string;
  kind: "opened" | "collateral_added" | "repayment" | "interest" | "closed";
  amount?: Money;
  at: string;
  by?: string;
}

export interface Loan extends Thresholds {
  id: string;
  status: "active" | "repaid";
  provider: string;
  collateral: { asset: string; amount: Money; value: Money; price: Money; holdingId: string };
  currency: string;
  principal: Money;
  interest: Money;
  outstanding: Money;
  apr: string;
  ltv: number;
  health: Health;
  liquidationPrice: Money;
  openedAt: string;
  closedAt?: string;
  events: LoanEvent[];
}

export interface CollateralOption extends Thresholds {
  holding: Holding;
  asset: string;
  price: Money;
  apr: string;
  provider: string;
  maxBorrow: Money;
}

export interface LoansOverview {
  items: Loan[];
  outstanding: Money;
  pledged: Money;
  availableToBorrow: Money;
  collateral: CollateralOption[];
  payoutTo: Holding[];
}

export const useLoans = () => useApiQuery<LoansOverview>(["loans"], "/loans");
export const useLoan = (id: string) => useApiQuery<Loan & { repayFrom: Holding[]; topUpFrom: Holding[] }>(["loans", id], `/loans/${id}`);

export const useOpenLoan = () =>
  useApiMutation((body: { collateralHoldingId: string; collateralAmount: string; amount: string; toHoldingId: string }) => api.post<{ loanId: string }>("/loans", body));
export const useRepay = (id: string) => useApiMutation((body: { fromHoldingId: string; amount: string }) => api.post<{ closed: boolean }>(`/loans/${id}/repay`, body));
export const useAddCollateral = (id: string) => useApiMutation((body: { fromHoldingId: string; amount: string }) => api.post<{ ltv: number }>(`/loans/${id}/collateral`, body));

/** Health for a loan-to-value against an asset's thresholds. */
export function healthOf(ltv: number, t: Thresholds): Health {
  if (ltv >= t.atRiskLtv) return "at_risk";
  if (ltv >= t.cautionLtv) return "caution";
  return "healthy";
}
