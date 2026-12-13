import { getAsset } from "./assets";

export type ConvertHint = "viaStablecoin";

export type ConvertRule = { allowed: true } | { allowed: false; hint?: ConvertHint };

/**
 * Conversion rules set by the founder (13 Dec 2026):
 * cash to cash and cash to stablecoin are allowed, crypto to crypto is allowed,
 * and cash to other crypto must go through a stablecoin first.
 */
export function canConvert(from: string, to: string): ConvertRule {
  if (from === to) return { allowed: false };
  const a = getAsset(from).kind;
  const b = getAsset(to).kind;
  const cashWithVolatile = (a === "fiat" && b === "crypto") || (a === "crypto" && b === "fiat");
  return cashWithVolatile ? { allowed: false, hint: "viaStablecoin" } : { allowed: true };
}
