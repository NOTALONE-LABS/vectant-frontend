import { money } from "@/lib/money";
import type { AttentionItem, BalanceSummary, CashAccount, Cashflow, CashflowPeriod, Listed, Me, Transaction, Wallet } from "@/lib/api/types";

/** Sample business from the design prototype. The mock API localises names the way the real one will. */
type L = "en" | "zh";
const pick = (l: L, en: string, zh: string) => (l === "zh" ? zh : en);
const usd = (n: number | string) => money(n, "USD");

const at = (daysAgo: number, hours: number, minutes: number) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
};

export const me = (l: L): Me => ({
  user: { id: "u_meiling", name: "Mei Ling Chen", givenName: pick(l, "Mei Ling", "美玲"), role: pick(l, "Finance", "财务") },
  business: { id: "b_harbourline", name: "Harbourline Logistics (Asia Pacific) Holdings Limited", verification: "approved" },
  permissions: [
    "payments.view", "payments.initiate", "payments.approve", "accounts.view", "accounts.manage",
    "cards.view", "cards.manage", "earn.view", "borrow.view", "trade.view", "team.view", "settings.view",
  ],
  capabilities: { products: ["accounts", "payments", "cards", "earn", "borrow", "trade", "qrPay"] },
  counts: { approvalsWaiting: 2, notificationsUnread: 3 },
});

export const summary = (): BalanceSummary => ({
  reportingCurrency: "USD",
  total: usd("1164930.42"),
  monthChange: usd("18204.10"),
  split: { cash: usd("532180.42"), crypto: usd("582400"), invested: usd("170350"), borrowed: usd("-120000") },
});

const FLOW: Record<CashflowPeriod, { in: number[]; out: number[]; totalIn: string; totalOut: string }> = {
  "30d": { in: [62, 48, 91, 74], out: [41, 55, 38, 63], totalIn: "275400", totalOut: "197120" },
  "90d": { in: [318, 402, 275], out: [286, 331, 197], totalIn: "995210", totalOut: "814630" },
  "12m": {
    in: [210, 244, 198, 265, 301, 280, 322, 296, 340, 318, 402, 275],
    out: [188, 201, 214, 230, 262, 255, 270, 301, 288, 286, 331, 197],
    totalIn: "3451900",
    totalOut: "3023400",
  },
};

export function cashflow(period: CashflowPeriod): Cashflow {
  const f = FLOW[period];
  const n = f.in.length;
  const weekly = period === "30d";
  const points = f.in.map((value, i) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    if (weekly) d.setDate(d.getDate() - d.getDay() + 1 - 7 * (n - 1 - i));
    else d.setMonth(d.getMonth() - (n - 1 - i), 1);
    return { start: d.toISOString(), in: usd(value * 1000), out: usd(f.out[i] * 1000) };
  });
  return { period, granularity: weekly ? "week" : "month", points, totalIn: usd(f.totalIn), totalOut: usd(f.totalOut) };
}

export const attention = (l: L): AttentionItem[] => [
  { id: "a1", type: "approvals", count: 2, sample: { amount: money("97344", "HKD"), counterparty: "Shenzhen Brightway" } },
  { id: "a2", type: "payment_failed", counterparty: "Nordwind GmbH", amount: money("4200", "EUR"), reason: pick(l, "The recipient's bank rejected it", "收款银行拒收") },
  { id: "a3", type: "loan_health", asset: "ETH", ltv: 0.68, liquidationLtv: 0.85 },
  { id: "a4", type: "document_needed", document: pick(l, "Proof of address", "地址证明"), person: "Daniel Wong" },
];

export const transactions = (l: L): Transaction[] => {
  const operating = { name: pick(l, "Operating", "运营账户"), code: "USD" };
  return [
    { id: "t1", kind: "receive", status: "completed", amount: usd("42000"), counterparty: "Kestrel Robotics Pte. Ltd.", account: operating, occurredAt: at(0, 9, 14) },
    { id: "t2", kind: "send", status: "pending_approval", amount: money("-97344", "HKD"), counterparty: "Shenzhen Brightway Components Co., Ltd.", approvals: { given: 1, required: 2 }, account: { name: pick(l, "Hong Kong payroll", "香港薪资账户"), code: "HKD" }, occurredAt: at(0, 8, 2) },
    { id: "t3", kind: "convert", status: "completed", amount: money("0.8421", "ETH"), convert: { from: "USD", to: "ETH" }, account: { name: pick(l, "Treasury wallet", "资金库钱包") }, occurredAt: at(1, 16, 40) },
    { id: "t4", kind: "card", status: "completed", amount: usd("-3912.77"), counterparty: "Amazon Web Services", cardLast4: "4821", account: operating, occurredAt: at(1, 3, 2) },
    { id: "t5", kind: "send", status: "failed", amount: money("-4200", "EUR"), counterparty: "Nordwind GmbH", account: { name: pick(l, "Europe suppliers", "欧洲供应商账户"), code: "EUR" }, occurredAt: at(2, 11, 30) },
    { id: "t6", kind: "send", status: "completed", amount: usd("-6500"), counterparty: "Amara Okafor", note: pick(l, "Contractor payout", "承包商付款"), account: operating, occurredAt: at(3, 15, 5) },
  ];
};

export const cashAccounts = (l: L): Listed<CashAccount> => ({
  total: usd("532180.42"),
  items: [
    { id: "usd", name: pick(l, "Operating", "运营账户"), currency: "USD", jurisdiction: { code: "US", name: pick(l, "United States", "美国") }, balance: usd("284930.42") },
    { id: "hkd", name: pick(l, "Hong Kong payroll", "香港薪资账户"), currency: "HKD", jurisdiction: { code: "HK", name: pick(l, "Hong Kong", "中国香港") }, balance: money("1204880", "HKD") },
    { id: "eur", name: pick(l, "Europe suppliers", "欧洲供应商账户"), currency: "EUR", jurisdiction: { code: "EU", name: pick(l, "Lithuania", "立陶宛") }, balance: money("86410.55", "EUR") },
    { id: "sgd", name: pick(l, "Singapore reserve", "新加坡储备账户"), currency: "SGD", jurisdiction: { code: "SG", name: pick(l, "Singapore", "新加坡") }, balance: money("0", "SGD") },
  ],
});

export const wallets = (l: L): Listed<Wallet> => ({
  total: usd("582400"),
  items: [
    { id: "w_eth", name: pick(l, "Treasury wallet", "资金库钱包"), chain: "Ethereum", symbol: "ETH", value: usd("571150"), holdings: [money("112.4", "ETH"), money("250000", "USDC")] },
    { id: "w_apt", name: pick(l, "Aptos wallet", "Aptos 钱包"), chain: "Aptos", symbol: "APT", value: usd("11250"), holdings: [money("1250", "APT")] },
  ],
});
