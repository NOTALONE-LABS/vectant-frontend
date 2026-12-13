"use client";

import { api } from "@/lib/api/client";
import { useApiMutation, useApiQuery } from "@/lib/api/queries";
import type { Holding } from "@/lib/api/types";
import type { Money } from "@/lib/money";

export type RateType = "variable" | "fixed";
export type Risk = "low" | "medium" | "high";
export type Payout = "daily" | "monthly" | "maturity";

export interface EarnProduct {
  id: string;
  name: string;
  provider: string;
  asset: string;
  kind: "cash" | "crypto";
  /** Indicative annual rate as a ratio, e.g. "0.0432". Never a promise. */
  rate: string;
  rateType: RateType;
  /** Days locked; 0 when you can redeem any time. */
  termDays: number;
  /** Days between redeeming and the money being back. */
  noticeDays: number;
  risk: Risk;
  payout: Payout;
  minimum: Money;
  fee: string;
  how: string;
  withdrawal: string;
  riskNote: string;
  held?: boolean;
}

export interface Position {
  id: string;
  product: EarnProduct;
  principal: Money;
  earned: Money;
  value: Money;
  valueReporting: Money;
  openedAt: string;
  maturesAt?: string;
  nextPayout?: string;
  redeemable: boolean;
  redeeming: { amount: Money; availableAt: string }[];
  sources: Holding[];
}

export interface ProductDetail extends EarnProduct {
  rateHistory: { at: string; rate: string }[];
  position: Position | null;
  sources: Holding[];
}

export const useEarnProducts = () => useApiQuery<{ items: EarnProduct[] }>(["earn", "products"], "/earn/products");
export const useEarnProduct = (id: string) => useApiQuery<ProductDetail>(["earn", "products", id], `/earn/products/${id}`);
export const usePositions = () => useApiQuery<{ items: Position[]; total: Money; earned: Money }>(["earn", "positions"], "/earn/positions");

export const useDeposit = () =>
  useApiMutation((body: { productId: string; fromHoldingId: string; amount: string }) =>
    api.post<{ positionId: string; transactionId: string; maturesAt?: string }>("/earn/deposits", body),
  );
export const useRedeem = () =>
  useApiMutation((body: { positionId: string; toHoldingId: string; amount: string }) =>
    api.post<{ transactionId: string; availableAt: string; closed: boolean }>("/earn/redemptions", body),
  );
