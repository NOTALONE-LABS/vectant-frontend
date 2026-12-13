import Decimal from "decimal.js";
import { http, type HttpHandler } from "msw";
import type { Money } from "@/lib/money";
import * as db from "../db/core";
import { ago, createStore, localise, newId, newRef, T, type Lang, type Text } from "../db/store";
import { handle, route } from "./util";

/* ------------------------------------------------------------------ data */

type Repeat = "none" | "weekly" | "monthly";

interface BatchRowStored {
  id: string;
  recipientId: string;
  name: string;
  amount: Money;
  reference?: string;
  status: "waiting" | "paid" | "failed" | "cancelled";
  transactionId?: string;
  failureReason?: Text;
}

interface BatchStored {
  id: string;
  name: string;
  createdById: string;
  createdAt: string;
  status: "pending_approval" | "processing" | "completed" | "partial" | "failed" | "rejected";
  rows: BatchRowStored[];
  approval?: { required: number; rule: Text; approverIds: string[]; decisions: Record<string, { decision: "approved" | "rejected"; at: string }> };
}

interface PaymentsState {
  /** Extra settings for scheduled payments, by transaction id. */
  schedules: Record<string, { repeat: Repeat; paused: boolean }>;
  batches: BatchStored[];
}

const RULE = T("Batches above US$10,000 need 2 approvals from Finance or the Owner", "超过 10,000 美元的批量付款需财务或所有者 2 人审批");
const THRESHOLD_USD = 10000;

const store = createStore<PaymentsState>("payments", () => ({
  schedules: { t13: { repeat: "monthly", paused: false } },
  batches: [
    {
      id: "b_nov",
      name: "November payroll",
      createdById: "m_meiling",
      createdAt: ago(13, 8, 45),
      status: "completed",
      rows: [
        { id: "br1", recipientId: "r_chen", name: "Chen Wei", amount: { amount: "38250", asset: "HKD" }, reference: "PAY-NOV", status: "paid", transactionId: "t10" },
        { id: "br2", recipientId: "r_siti", name: "Siti Rahman", amount: { amount: "34600", asset: "HKD" }, reference: "PAY-NOV", status: "paid", transactionId: "t11" },
      ],
    },
  ],
}));

const state = () => store.get();
const save = () => store.save();

/* ------------------------------------------------------------------ batches */

const totals = (rows: { amount: Money }[]) => {
  const byAsset = new Map<string, Decimal>();
  for (const r of rows) byAsset.set(r.amount.asset, (byAsset.get(r.amount.asset) ?? new Decimal(0)).plus(r.amount.amount));
  return [...byAsset].map(([asset, sum]) => ({ amount: sum.toString(), asset }));
};

/** The cash account a batch row is paid from: the one in the row's currency. */
const sourceFor = (asset: string) => db.holdings().find((h) => h.kind === "cash" && h.asset === asset);

function payRow(batch: BatchStored, row: BatchRowStored) {
  const from = sourceFor(row.amount.asset);
  const recipient = db.bank().recipients.find((r) => r.id === row.recipientId);
  if (!recipient) {
    row.status = "failed";
    row.failureReason = T("The recipient was removed before the batch was paid", "批量付款执行前，收款人已被删除");
    return;
  }
  if (!from || new Decimal(from.balance.amount).lt(row.amount.amount)) {
    row.status = "failed";
    row.failureReason = T(`There wasn't enough money in the ${row.amount.asset} account`, `${row.amount.asset} 账户余额不足`);
    return;
  }
  const method = recipient.methods[0];
  const toAsset = method?.currency ?? row.amount.asset;
  const q = db.quote({ from: row.amount.asset, to: toAsset, amount: row.amount.amount, side: "send", route: "external" }, "en");
  const qZh = db.quote({ from: row.amount.asset, to: toAsset, amount: row.amount.amount, side: "send", route: "external" }, "zh");
  db.adjust(from.id, new Decimal(row.amount.amount).neg());
  const tx = db.addTransaction({
    kind: "send", status: "processing", completesAt: new Date(Date.now() + 15_000).toISOString(),
    amount: { amount: new Decimal(row.amount.amount).neg().toString(), asset: row.amount.asset },
    counterAmount: toAsset !== row.amount.asset ? q.receive : undefined, rate: toAsset !== row.amount.asset ? q.rate : undefined,
    counterparty: recipient.name, recipientId: recipient.id, fee: q.fee, holdingId: from.id,
    note: T(batch.name, batch.name), reference: row.reference || newRef(), arrival: T(q.arrival, qZh.arrival),
    createdById: batch.createdById,
  });
  row.status = "paid";
  row.transactionId = tx.id;
}

function runBatch(batch: BatchStored) {
  for (const row of batch.rows) if (row.status === "waiting") payRow(batch, row);
  const paid = batch.rows.filter((r) => r.status === "paid").length;
  batch.status = paid === batch.rows.length ? "processing" : paid === 0 ? "failed" : "partial";
}

/** Batches whose payments have all arrived read as completed. */
function settle(batch: BatchStored) {
  if (batch.status !== "processing") return;
  const done = batch.rows.every((r) => db.bank().transactions.find((tx) => tx.id === r.transactionId)?.status === "completed");
  if (done) batch.status = "completed";
}

function viewBatch(batch: BatchStored, lang: Lang) {
  settle(batch);
  const me = db.currentMember();
  const a = batch.approval;
  return {
    id: batch.id,
    name: batch.name,
    status: batch.status,
    createdBy: db.memberName(batch.createdById),
    createdAt: batch.createdAt,
    count: batch.rows.length,
    totals: totals(batch.rows),
    rows: batch.rows.map((r) => localise(r, lang)),
    approval: a && {
      required: a.required,
      given: Object.values(a.decisions).filter((d) => d.decision === "approved").length,
      rule: a.rule[lang],
      requestedBy: db.memberName(batch.createdById),
      approvers: a.approverIds.map((id) => ({ id, name: db.memberName(id), decision: a.decisions[id]?.decision ?? ("waiting" as const), at: a.decisions[id]?.at })),
      canApprove: batch.status === "pending_approval" && a.approverIds.includes(me.id) && !a.decisions[me.id] && db.can("payments.approve"),
    },
  };
}

function findBatch(id: string) {
  const batch = state().batches.find((b) => b.id === id);
  if (!batch) throw new db.MockError(404, "not_found");
  return batch;
}

/* ------------------------------------------------------------------ handlers */

export const paymentsHandlers: HttpHandler[] = [
  http.get(route("/payments/batches"), handle(({ lang }) => {
    const items = db.session().empty ? [] : state().batches.map((b) => viewBatch(b, lang));
    save();
    return { items };
  })),

  http.get(route("/payments/batches/:id"), handle(({ params, lang }) => {
    const view = viewBatch(findBatch(params.id), lang);
    save();
    return view;
  })),

  http.post(route("/payments/batches"), handle(async ({ request, lang }) => {
    if (!db.can("payments.initiate")) throw new db.MockError(403, "forbidden");
    const body = (await request.json()) as { name: string; rows: { recipientId: string; amount: Money; reference?: string }[] };
    if (!body.rows.length) throw new db.MockError(422, "invalid_amount");
    const rows: BatchRowStored[] = body.rows.map((r) => {
      const recipient = db.bank().recipients.find((x) => x.id === r.recipientId);
      if (!recipient) throw new db.MockError(404, "not_found");
      if (!(Number(r.amount.amount) > 0)) throw new db.MockError(422, "invalid_amount");
      return { id: newId("br"), recipientId: recipient.id, name: recipient.name, amount: r.amount, reference: r.reference, status: "waiting" };
    });
    const me = db.currentMember();
    const batch: BatchStored = { id: newId("b"), name: body.name, createdById: me.id, createdAt: new Date().toISOString(), status: "processing", rows };
    const usd = rows.reduce((sum, r) => sum.plus(db.toUsd(r.amount)), new Decimal(0));
    if (usd.gt(THRESHOLD_USD) && me.role !== "owner") {
      const approverIds = db.bank().members.filter((x) => x.id !== me.id && x.status === "active" && (x.role === "owner" || x.role === "finance")).map((x) => x.id);
      batch.status = "pending_approval";
      batch.approval = { required: Math.min(2, approverIds.length), rule: RULE, approverIds, decisions: {} };
      db.notify({ type: "approval", title: T("A batch payout needs approval", "有一笔批量付款待审批"), body: T(`${body.name}, ${rows.length} payments, requested by ${me.name}.`, `${body.name}，共 ${rows.length} 笔，由 ${me.name} 提交。`), href: `/payments/batch/${batch.id}` });
    } else {
      runBatch(batch);
    }
    state().batches.unshift(batch);
    save();
    return viewBatch(batch, lang);
  }, { latency: 900 })),

  http.post(route("/payments/batches/:id/:decision"), handle(({ params, lang }) => {
    const batch = findBatch(params.id);
    const decision = params.decision === "approve" ? "approved" : params.decision === "reject" ? "rejected" : null;
    if (!decision) throw new db.MockError(404, "not_found");
    if (!batch.approval || batch.status !== "pending_approval") throw new db.MockError(409, "not_pending");
    const me = db.currentMember();
    if (!batch.approval.approverIds.includes(me.id) || batch.approval.decisions[me.id] || !db.can("payments.approve")) throw new db.MockError(403, "forbidden");
    batch.approval.decisions[me.id] = { decision, at: new Date().toISOString() };
    const given = Object.values(batch.approval.decisions).filter((d) => d.decision === "approved").length;
    if (decision === "rejected") {
      batch.status = "rejected";
      for (const r of batch.rows) r.status = "cancelled";
    } else if (given >= batch.approval.required) {
      runBatch(batch);
    }
    save();
    return viewBatch(batch, lang);
  }, { latency: 700 })),

  /* Scheduled and recurring payments: the core list plus how often and whether paused. */
  http.get(route("/payments/scheduled"), handle(({ lang }) => {
    if (db.session().empty) return { items: [] };
    const items = db.bank().transactions
      .filter((tx) => tx.status === "scheduled")
      .sort((a, b) => Date.parse(a.scheduledFor ?? "") - Date.parse(b.scheduledFor ?? ""))
      .map((tx) => ({ transaction: db.viewTransaction(tx, lang), ...(state().schedules[tx.id] ?? { repeat: "none", paused: false }) }));
    return { items };
  })),

  http.patch(route("/payments/scheduled/:id"), handle(async ({ params, request, lang }) => {
    if (!db.can("payments.initiate")) throw new db.MockError(403, "forbidden");
    const tx = db.bank().transactions.find((x) => x.id === params.id && x.status === "scheduled");
    if (!tx) throw new db.MockError(409, "not_cancellable");
    const patch = (await request.json()) as { paused?: boolean; repeat?: Repeat };
    const current = state().schedules[tx.id] ?? { repeat: "none", paused: false };
    state().schedules[tx.id] = { ...current, ...patch };
    save();
    return { transaction: db.viewTransaction(tx, lang), ...state().schedules[tx.id] };
  })),

];

