import type { Money } from "@/lib/money";

export type Permission =
  | "payments.view" | "payments.initiate" | "payments.approve"
  | "accounts.view" | "accounts.manage"
  | "cards.view" | "cards.manage"
  | "earn.view" | "borrow.view" | "trade.view"
  | "team.view" | "team.manage" | "settings.view";

export type Product = "accounts" | "payments" | "cards" | "earn" | "borrow" | "trade" | "qrPay";

export interface Me {
  user: { id: string; name: string; givenName: string; role: string };
  business: { id: string; name: string; verification: "approved" | "in_review" | "action_required" | "rejected" };
  permissions: Permission[];
  capabilities: { products: Product[] };
  counts: { approvalsWaiting: number; notificationsUnread: number };
}

export interface BalanceSummary {
  reportingCurrency: string;
  total: Money;
  monthChange: Money;
  split: { cash: Money; crypto: Money; invested: Money; borrowed: Money };
}

export type CashflowPeriod = "30d" | "90d" | "12m";

export interface Cashflow {
  period: CashflowPeriod;
  granularity: "week" | "month";
  points: { start: string; in: Money; out: Money }[];
  totalIn: Money;
  totalOut: Money;
}

export type AttentionItem =
  | { id: string; type: "approvals"; count: number; sample: { amount: Money; counterparty: string } }
  | { id: string; type: "payment_failed"; counterparty: string; amount: Money; reason: string }
  | { id: string; type: "loan_health"; asset: string; ltv: number; liquidationLtv: number }
  | { id: string; type: "document_needed"; document: string; person: string };

export type TransactionKind = "receive" | "send" | "convert" | "card";
export type TransactionStatus = "completed" | "processing" | "pending_approval" | "scheduled" | "failed";

export interface Transaction {
  id: string;
  kind: TransactionKind;
  status: TransactionStatus;
  /** Signed from the business's point of view. */
  amount: Money;
  counterparty?: string;
  convert?: { from: string; to: string };
  note?: string;
  cardLast4?: string;
  approvals?: { given: number; required: number };
  account: { name: string; code?: string };
  occurredAt: string;
}

export interface CashAccount {
  id: string;
  name: string;
  currency: string;
  jurisdiction: { code: string; name: string };
  balance: Money;
}

export interface Wallet {
  id: string;
  name: string;
  chain: string;
  symbol: string;
  value: Money;
  holdings: Money[];
}

export interface Listed<T> {
  items: T[];
  total: Money;
}
