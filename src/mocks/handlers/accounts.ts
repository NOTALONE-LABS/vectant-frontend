import { http, HttpResponse, type HttpHandler } from "msw";
import * as db from "../db/core";
import { handle, route } from "./util";

/** Monthly statements for a cash account: the last six full months. */
function months() {
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 1 - i, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}

const findAccount = (id: string) => {
  const account = db.bank().accounts.find((a) => a.id === id);
  if (!account) throw new db.MockError(404, "not_found");
  return account;
};

export const accountsHandlers: HttpHandler[] = [
  http.get(route("/accounts/:id/statements"), handle(({ params }) => {
    const account = findAccount(params.id);
    return { items: account.status === "pending" ? [] : months().map((month) => ({ id: month, month, format: "csv" })) };
  })),

  http.get(route("/accounts/:id/statements/:month"), handle(({ params }) => {
    const account = findAccount(params.id);
    const rows = db
      .bank()
      .transactions.filter((tx) => tx.holdingId === account.id && tx.occurredAt.startsWith(params.month))
      .map((tx) => [tx.occurredAt.slice(0, 10), tx.kind, tx.counterparty ?? "", tx.reference ?? "", tx.amount.amount, tx.amount.asset, tx.status].map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","));
    const csv = ["date,type,counterparty,reference,amount,currency,status", ...rows].join("\n");
    return new HttpResponse(csv, {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="vectant-${account.currency.toLowerCase()}-${params.month}.csv"` },
    });
  })),
];
