"use client";

import { useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { useApiMutation } from "@/lib/api/queries";
import type { Transaction } from "@/lib/api/types";

export interface MerchantCode {
  merchant: { name: string; city: string; country: string };
  currency: string;
  /** Set when the merchant fixed the amount in the code. */
  amount?: string;
}

/** Looks up what a scanned code asks for. Never changes anything, so it doesn't refresh other data. */
export const useResolveCode = () => useMutation({ mutationFn: (payload: string) => api.post<MerchantCode>("/qr/resolve", { payload }) });

export const usePayCode = () =>
  useApiMutation((body: { payload: string; fromHoldingId: string; amount: string }) => api.post<Transaction>("/qr/pay", body));

/** Two-digit tag, two-digit length, value: the EMV merchant-presented layout. */
const field = (tag: string, value: string) => `${tag}${String(value.length).padStart(2, "0")}${value}`;

/** A Hong Kong café's code, for trying Scan to pay without a real one. */
export const SAMPLE_CODE = [
  field("00", "01"),
  field("01", "12"),
  field("26", field("00", "hk.com.hkicl") + field("02", "88231409")),
  field("52", "5812"),
  field("53", "344"),
  field("54", "186.00"),
  field("58", "HK"),
  field("59", "Lucky Dragon Tea House"),
  field("60", "Hong Kong"),
  field("63", "8F3A"),
].join("");
