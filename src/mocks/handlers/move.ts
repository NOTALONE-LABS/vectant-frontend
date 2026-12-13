import Decimal from "decimal.js";
import { http, type HttpHandler } from "msw";
import * as db from "../db/core";
import { T } from "../db/store";
import { handle, route } from "./util";

/** ISO 4217 numeric codes used in merchant payment codes. */
const CURRENCY: Record<string, string> = { "344": "HKD", "702": "SGD", "840": "USD", "978": "EUR", "156": "CNY", "826": "GBP" };

/**
 * Reads an EMV merchant-presented code (the format behind FPS in Hong Kong and
 * SGQR / PayNow in Singapore): a run of two-digit tag, two-digit length, value.
 */
export function parseMerchantCode(payload: string) {
  const fields: Record<string, string> = {};
  let i = 0;
  while (i + 4 <= payload.length) {
    const tag = payload.slice(i, i + 2);
    const len = Number(payload.slice(i + 2, i + 4));
    if (!Number.isFinite(len)) return null;
    fields[tag] = payload.slice(i + 4, i + 4 + len);
    i += 4 + len;
  }
  if (fields["00"] !== "01" || !fields["59"]) return null;
  const currency = CURRENCY[fields["53"] ?? ""];
  if (!currency) return null;
  return {
    merchant: { name: fields["59"], city: fields["60"] ?? "", country: fields["58"] ?? "" },
    currency,
    amount: fields["54"] ? new Decimal(fields["54"]).toFixed(2) : undefined,
  };
}

/** Mock endpoints for Move money beyond the core: merchant QR payments. */
export const moveHandlers: HttpHandler[] = [
  http.post(route("/qr/resolve"), handle(async ({ request }) => {
    const { payload } = (await request.json()) as { payload: string };
    const code = parseMerchantCode(payload ?? "");
    if (!code || !["HK", "SG"].includes(code.merchant.country)) throw new db.MockError(422, "unsupported_code");
    return code;
  }, { latency: 400 })),

  http.post(route("/qr/pay"), handle(async ({ request, lang }) => {
    const body = (await request.json()) as { payload: string; fromHoldingId: string; amount: string };
    const code = parseMerchantCode(body.payload ?? "");
    if (!code) throw new db.MockError(422, "unsupported_code");
    if (!db.can("payments.initiate")) throw new db.MockError(403, "forbidden");
    const from = db.holding(body.fromHoldingId);
    if (!from) throw new db.MockError(404, "not_found");
    const owed = code.amount ?? body.amount;
    if (!(Number(owed) > 0)) throw new db.MockError(422, "invalid_amount");
    const q = db.quote({ from: from.asset, to: code.currency, amount: owed, side: "receive", route: "external" }, lang);
    if (new Decimal(q.send.amount).gt(from.balance.amount)) throw new db.MockError(422, "insufficient_funds");
    db.adjust(from.id, new Decimal(q.send.amount).neg());
    const tx = db.addTransaction({
      kind: "send", status: "completed",
      amount: { amount: new Decimal(q.send.amount).neg().toString(), asset: from.asset },
      counterAmount: from.asset !== code.currency ? q.receive : undefined,
      rate: from.asset !== code.currency ? q.rate : undefined,
      fee: q.fee, counterparty: code.merchant.name, holdingId: from.id,
      note: T(`Scan to pay · ${code.merchant.city}`, `扫码支付 · ${code.merchant.city}`),
    });
    return db.viewTransaction(tx, lang);
  }, { latency: 900 })),
];
