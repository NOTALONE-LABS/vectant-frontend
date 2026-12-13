"use client";

import { API_BASE } from "@/lib/api/client";
import { useApiQuery } from "@/lib/api/queries";

/** A named account the business can open. Served by the API; the list depends on where the business is. */
export interface AccountProduct {
  currency: string;
  jurisdiction: { code: string; name: string };
  rails: { name: string; fields: string[] }[];
  available: boolean;
  opened: boolean;
  eta?: string;
}

export const useAccountProducts = (enabled = true) => useApiQuery<{ items: AccountProduct[] } | AccountProduct[]>(["account-products"], enabled ? "/accounts/products" : null);

export type Region = "americas" | "europe" | "middleEast" | "asiaPacific" | "africa";
export const REGIONS: Region[] = ["americas", "europe", "middleEast", "asiaPacific", "africa"];

const REGION_OF: Record<string, Region> = {
  USD: "americas",
  EUR: "europe",
  GBP: "europe",
  AED: "middleEast",
  HKD: "asiaPacific",
  SGD: "asiaPacific",
  JPY: "asiaPacific",
  PHP: "asiaPacific",
  THB: "asiaPacific",
  MYR: "asiaPacific",
  IDR: "asiaPacific",
  VND: "asiaPacific",
  NGN: "africa",
  KES: "africa",
  GHS: "africa",
};
/** Groups currencies by region for the picker. */
export const regionOf = (currency: string): Region => REGION_OF[currency] ?? "americas";

export interface Statement {
  id: string;
  month: string;
  format: "csv";
}
export const useStatements = (accountId: string) => useApiQuery<{ items: Statement[] }>(["accounts", accountId, "statements"], `/accounts/${accountId}/statements`);

/** Fetches one statement and saves it. Statements are files, so this skips the JSON client. */
export async function downloadStatement(accountId: string, month: string, locale: string) {
  const response = await fetch(`${API_BASE}/accounts/${accountId}/statements/${month}`, { headers: { "Accept-Language": locale }, credentials: "same-origin" });
  if (!response.ok) throw new Error("download_failed");
  const blob = await response.blob();
  const name = /filename="([^"]+)"/.exec(response.headers.get("Content-Disposition") ?? "")?.[1] ?? `statement-${month}.csv`;
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
