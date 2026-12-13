import Decimal from "decimal.js";
import { ACCOUNT_PRODUCTS, productFor } from "../db/account-products";
import { http, HttpResponse } from "msw";
import type { CashflowPeriod, QuoteRequest, SendRequest, TransactionKind, TransactionStatus, TransferRequest } from "@/lib/api/types";
import * as db from "../db/core";
import { localise, newId, resetAllStores, T } from "../db/store";
import { handle, query, route } from "./util";

export const coreHandlers = [
  /* ---------------------------------------------------------------- session */
  http.get(route("/me"), handle(({ lang }) => db.me(lang), { latency: 80 })),
  http.post(route("/session"), handle(() => {
    db.updateSession({ signedIn: true });
    return { ok: true };
  }, { auth: false })),
  http.delete(route("/session"), handle(() => {
    db.updateSession({ signedIn: false });
  }, { auth: false })),
  http.post(route("/step-up"), handle(async ({ request }) => {
    const body = (await request.json()) as { method: "passkey" | "code"; code?: string };
    if (body.method === "code" && body.code !== "123456" && body.code?.length !== 6) throw new db.MockError(422, "invalid_code");
    return { token: newId("su") };
  }, { latency: 600 })),
  http.post(route("/businesses/switch"), handle(async ({ request }) => {
    const { businessId } = (await request.json()) as { businessId: string };
    db.updateSession({ businessId });
  })),

  /* ---------------------------------------------------------------- developer scenarios */
  http.get(route("/dev/scenario"), handle(() => ({ ...db.session(), members: db.bank().members.map((x) => ({ id: x.id, name: x.name, role: x.role })) }), { auth: false, latency: 0 })),
  http.post(route("/dev/scenario"), handle(async ({ request }) => db.updateSession((await request.json()) as Partial<db.Session>), { auth: false, latency: 0 })),
  http.post(route("/dev/reset"), handle(() => {
    resetAllStores();
    localStorage.removeItem("vt-mock:session");
  }, { auth: false, latency: 0 })),

  /* ---------------------------------------------------------------- balances */
  http.get(route("/balances/summary"), handle(() => db.summary())),
  http.get(route("/cashflow"), handle(({ request }) => db.cashflow((query(request).get("period") ?? "90d") as CashflowPeriod))),
  http.get(route("/attention"), handle(({ lang }) => ({ items: db.attention(lang) }))),
  http.get(route("/rates"), handle(() => db.RATES, { latency: 50 })),
  http.get(route("/holdings"), handle(({ lang }) => ({ items: localise(db.holdings(), lang) }))),

  /* ---------------------------------------------------------------- accounts and wallets */
  http.get(route("/accounts"), handle(({ lang }) => {
    const items = db.bank().accounts.map((a) => db.viewAccount(a, lang));
    const total = items.reduce((acc, a) => acc.plus(db.toUsd(a.balance)), new Decimal(0));
    return { items, total: { amount: total.toFixed(2), asset: db.REPORTING } };
  })),
  http.get(route("/accounts/products"), handle(({ lang }) => {
    const opened = new Set(db.bank().accounts.map((a) => a.currency));
    return { items: localise(ACCOUNT_PRODUCTS.map((p) => ({ ...p, available: true, opened: opened.has(p.currency) })), lang) };
  })),
  http.get(route("/accounts/:id"), handle(({ params, lang }) => {
    const a = db.bank().accounts.find((x) => x.id === params.id);
    if (!a) throw new db.MockError(404, "not_found");
    return db.viewAccount(a, lang);
  })),
  http.post(route("/accounts"), handle(async ({ request, lang }) => {
    const { currency, name } = (await request.json()) as { currency: string; name?: string };
    const product = productFor(currency);
    if (!product) throw new db.MockError(400, "invalid_currency");
    if (db.bank().accounts.some((a) => a.currency === currency)) throw new db.MockError(409, "already_open");
    const pending = T("Issued when the account opens", "账户开通后提供");
    const row: db.AccountRow = {
      id: newId("acc"),
      name: name ? T(name, name) : T(`${currency} account`, `${currency} 账户`),
      currency, jurisdiction: product.jurisdiction, balance: "0", status: "pending",
      rails: product.rails.map((r) => ({
        name: r.name,
        details: r.fields.map((label, i) => (i === 0 && label.en === "Account holder"
          ? { label, value: db.BUSINESSES[0].name, copy: true }
          : { label, value: pending as unknown as string })),
      })),
    };
    db.bank().accounts.push(row);
    db.saveBank();
    return db.viewAccount(row, lang);
  })),
  http.get(route("/wallets"), handle(({ lang }) => {
    const items = db.bank().wallets.map((w) => db.viewWallet(w, lang));
    const total = items.reduce((acc, w) => acc.plus(w.value.amount), new Decimal(0));
    return { items, total: { amount: total.toFixed(2), asset: db.REPORTING } };
  })),
  http.get(route("/wallets/:id"), handle(({ params, lang }) => {
    const w = db.bank().wallets.find((x) => x.id === params.id);
    if (!w) throw new db.MockError(404, "not_found");
    return db.viewWallet(w, lang);
  })),
  http.post(route("/wallets"), handle(async ({ request, lang }) => {
    const { chain, name } = (await request.json()) as { chain: "Ethereum" | "Aptos"; name: string };
    const hex = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join("");
    const row: db.WalletRow = {
      id: newId("w"), name: T(name, name), chain, symbol: chain === "Aptos" ? "APT" : "ETH", address: `0x${hex(chain === "Aptos" ? 64 : 40)}`,
      balances: chain === "Aptos" ? { APT: "0" } : { ETH: "0", USDC: "0" }, status: "active",
    };
    db.bank().wallets.push(row);
    db.saveBank();
    return db.viewWallet(row, lang);
  })),

  /* ---------------------------------------------------------------- transactions */
  http.get(route("/transactions"), handle(({ request, lang }) => {
    const p = query(request);
    const q = p.get("q")?.toLowerCase();
    const kind = p.get("kind") as TransactionKind | null;
    const status = p.get("status") as TransactionStatus | null;
    const accountId = p.get("accountId");
    const cardId = p.get("cardId");
    const recipientId = p.get("recipientId");
    const limit = Number(p.get("limit") ?? 25);
    const offset = Number(p.get("cursor") ?? 0);
    if (db.session().empty) return { items: [], total: 0 };
    const all = db.bank().transactions.filter((tx) => {
      if (kind && tx.kind !== kind) return false;
      if (status && tx.status !== status) return false;
      if (accountId && tx.holdingId !== accountId && !tx.holdingId.startsWith(`${accountId}:`)) return false;
      if (cardId && tx.cardId !== cardId) return false;
      if (recipientId && tx.recipientId !== recipientId) return false;
      if (q) {
        const hay = [tx.counterparty, tx.reference, tx.note?.en, tx.note?.zh, tx.amount.asset].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
    const items = all.slice(offset, offset + limit).map((tx) => db.viewTransaction(tx, lang));
    return { items, total: all.length, nextCursor: offset + limit < all.length ? String(offset + limit) : undefined };
  })),
  http.get(route("/transactions/:id"), handle(({ params, lang }) => {
    const tx = db.bank().transactions.find((x) => x.id === params.id);
    if (!tx) throw new db.MockError(404, "not_found");
    return db.viewTransaction(tx, lang);
  })),
  http.post(route("/transactions/:id/cancel"), handle(({ params, lang }) => {
    const tx = db.bank().transactions.find((x) => x.id === params.id);
    if (!tx || (tx.status !== "scheduled" && tx.status !== "pending_approval")) throw new db.MockError(409, "not_cancellable");
    db.bank().transactions.splice(db.bank().transactions.indexOf(tx), 1);
    db.saveBank();
    return db.viewTransaction(tx, lang);
  })),

  /* ---------------------------------------------------------------- money movement */
  http.post(route("/quotes"), handle(async ({ request, lang }) => db.quote((await request.json()) as QuoteRequest, lang), { latency: 250 })),
  http.post(route("/payments"), handle(async ({ request, lang }) => db.viewTransaction(db.send((await request.json()) as SendRequest), lang), { latency: 900 })),
  http.post(route("/transfers"), handle(async ({ request, lang }) => db.viewTransaction(db.transfer((await request.json()) as TransferRequest), lang), { latency: 700 })),

  /* ---------------------------------------------------------------- approvals */
  http.get(route("/approvals"), handle(({ lang }) => {
    const me = db.currentMember();
    const pending = db.bank().transactions.filter((tx) => tx.status === "pending_approval").map((tx) => db.viewTransaction(tx, lang));
    return {
      waitingForMe: pending.filter((tx) => tx.approval?.canApprove),
      requestedByMe: pending.filter((tx) => db.bank().transactions.find((r) => r.id === tx.id)?.approval?.requestedById === me.id),
      others: pending.filter((tx) => !tx.approval?.canApprove && db.bank().transactions.find((r) => r.id === tx.id)?.approval?.requestedById !== me.id),
    };
  })),
  http.post(route("/approvals/:id/approve"), handle(({ params, lang }) => db.viewTransaction(db.decide(params.id, "approved"), lang), { latency: 700 })),
  http.post(route("/approvals/:id/reject"), handle(({ params, lang }) => db.viewTransaction(db.decide(params.id, "rejected"), lang), { latency: 700 })),

  /* ---------------------------------------------------------------- recipients */
  http.get(route("/recipients"), handle(({ lang }) => ({ items: db.session().empty ? [] : db.bank().recipients.map((r) => db.viewRecipient(r, lang)) }))),
  http.get(route("/recipients/:id"), handle(({ params, lang }) => {
    const r = db.bank().recipients.find((x) => x.id === params.id);
    if (!r) throw new db.MockError(404, "not_found");
    return db.viewRecipient(r, lang);
  })),
  http.post(route("/recipients"), handle(async ({ request, lang }) => {
    const body = (await request.json()) as Omit<db.RecipientRow, "id" | "verified" | "methods"> & {
      methods: { kind: "bank" | "wallet"; currency: string; chain?: string; country?: string; details: { label: string; value: string }[] }[];
    };
    const row: db.RecipientRow = {
      ...body, id: newId("r"), verified: false,
      methods: body.methods.map((x) => {
        const last = x.details.at(-1)?.value.replace(/\s/g, "") ?? "";
        const label = x.kind === "wallet"
          ? T(`${x.currency} wallet ${last.slice(0, 5)}…${last.slice(-4)}`, `${x.currency} 钱包 ${last.slice(0, 5)}…${last.slice(-4)}`)
          : T(`${x.currency} account ending ${last.slice(-4)}`, `${x.currency} 账户，尾号 ${last.slice(-4)}`);
        return { ...x, id: newId("pm"), label, details: x.details.map((d) => ({ label: T(d.label, d.label), value: d.value, copy: true })) };
      }),
    };
    db.bank().recipients.unshift(row);
    db.saveBank();
    return db.viewRecipient(row, lang);
  })),
  http.delete(route("/recipients/:id"), handle(({ params }) => {
    const list = db.bank().recipients;
    const i = list.findIndex((x) => x.id === params.id);
    if (i >= 0) list.splice(i, 1);
    db.saveBank();
  })),

  /* ---------------------------------------------------------------- members (read; team area adds writes) */
  http.get(route("/members"), handle(({ lang }) => ({ items: db.bank().members, roles: localise(db.ROLE_LABEL, lang) }))),

  /* ---------------------------------------------------------------- notifications */
  http.get(route("/notifications"), handle(({ lang }) => ({ items: localise(db.bank().notifications, lang) }))),
  http.post(route("/notifications/read"), handle(async ({ request }) => {
    const { ids } = (await request.json()) as { ids?: string[] };
    for (const n of db.bank().notifications) if (!ids || ids.includes(n.id)) n.read = true;
    db.saveBank();
  })),
];

export { HttpResponse };
