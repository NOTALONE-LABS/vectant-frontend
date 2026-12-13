export type AssetKind = "fiat" | "stablecoin" | "crypto";

export interface Asset {
  code: string;
  kind: AssetKind;
  /** Decimal places shown at rest. */
  decimals: number;
  /** Decimal places accepted while typing. */
  maxDecimals: number;
  /** Symbol placed before the number. Assets without one show the code after the number. */
  prefix?: string;
}

const fiat = (code: string, prefix: string, decimals = 2): Asset => ({
  code,
  kind: "fiat",
  decimals,
  maxDecimals: decimals,
  prefix,
});

/** An empty prefix shows the code after the number ("1,000.00 AED"). Prefixes are explicit so one currency never reads as another ("US$", "HK$", "S$"). */
export const ASSETS: Record<string, Asset> = {
  USD: fiat("USD", "US$"),
  HKD: fiat("HKD", "HK$"),
  EUR: fiat("EUR", "€"),
  SGD: fiat("SGD", "S$"),
  GBP: fiat("GBP", "£"),
  AUD: fiat("AUD", "A$"),
  CAD: fiat("CAD", "C$"),
  CNY: fiat("CNY", "CN¥"),
  JPY: fiat("JPY", "JP¥", 0),
  AED: fiat("AED", ""),
  PHP: fiat("PHP", "₱"),
  NGN: fiat("NGN", "₦"),
  KES: fiat("KES", ""),
  GHS: fiat("GHS", ""),
  THB: fiat("THB", "฿"),
  MYR: fiat("MYR", "RM"),
  IDR: fiat("IDR", "Rp", 0),
  VND: fiat("VND", "₫", 0),
  USDC: { code: "USDC", kind: "stablecoin", decimals: 2, maxDecimals: 6 },
  ETH: { code: "ETH", kind: "crypto", decimals: 4, maxDecimals: 8 },
  APT: { code: "APT", kind: "crypto", decimals: 2, maxDecimals: 8 },
};

export function getAsset(code: string): Asset {
  return ASSETS[code] ?? { code, kind: "crypto", decimals: 2, maxDecimals: 8 };
}
