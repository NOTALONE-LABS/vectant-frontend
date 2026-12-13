import { delay, http, HttpResponse } from "msw";
import { API_BASE } from "@/lib/api/client";
import type { CashflowPeriod } from "@/lib/api/types";
import * as db from "./data";

const lang = (request: Request) => (request.headers.get("accept-language")?.startsWith("zh") ? "zh" : "en");
const route = (path: string) => `${API_BASE}${path}`;

export const handlers = [
  http.get(route("/me"), async ({ request }) => {
    await delay(120);
    return HttpResponse.json(db.me(lang(request)));
  }),
  http.get(route("/balances/summary"), async () => {
    await delay(250);
    return HttpResponse.json(db.summary());
  }),
  http.get(route("/cashflow"), async ({ request }) => {
    await delay(250);
    const period = (new URL(request.url).searchParams.get("period") ?? "90d") as CashflowPeriod;
    return HttpResponse.json(db.cashflow(period));
  }),
  http.get(route("/attention"), async ({ request }) => {
    await delay(250);
    return HttpResponse.json({ items: db.attention(lang(request)) });
  }),
  http.get(route("/transactions"), async ({ request }) => {
    await delay(300);
    const limit = Number(new URL(request.url).searchParams.get("limit") ?? 20);
    return HttpResponse.json({ items: db.transactions(lang(request)).slice(0, limit) });
  }),
  http.get(route("/accounts"), async ({ request }) => {
    await delay(250);
    return HttpResponse.json(db.cashAccounts(lang(request)));
  }),
  http.get(route("/wallets"), async ({ request }) => {
    await delay(250);
    return HttpResponse.json(db.wallets(lang(request)));
  }),
];
