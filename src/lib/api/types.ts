import type { Money } from "@/lib/money";

/* ------------------------------------------------------------------ access */

export type Role = "owner" | "admin" | "finance" | "trader" | "cardholder" | "viewer";

export type Permission =
  | "accounts.view" | "accounts.manage"
  | "payments.view" | "payments.initiate" | "payments.approve"
  | "cards.view" | "cards.manage" | "cards.issue"
  | "earn.view" | "earn.manage"
  | "borrow.view" | "borrow.manage"
  | "trade.view" | "trade.place"
  | "team.view" | "team.manage"
  | "settings.view" | "settings.manage";

export type Product = "accounts" | "payments" | "cards" | "earn" | "borrow" | "trade" | "qrPay";

export type Verification = "approved" | "in_review" | "action_required" | "rejected" | "not_started";

export interface BusinessSummary {
  id: string;
  name: string;
  verification: Verification;
}

export interface Me {
  user: { id: string; name: string; givenName: string; email: string; role: Role; roleLabel: string };
  business: BusinessSummary;
  businesses: BusinessSummary[];
  permissions: Permission[];
  capabilities: { products: Product[]; currencies: string[]; chains: string[]; qrRegions: string[] };
  preferences: { reportingCurrency: string; timeZone: string };
  counts: { approvalsWaiting: number; notificationsUnread: number };
}

/* ------------------------------------------------------------------ balances */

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
  | { id: string; type: "payment_failed"; transactionId: string; counterparty: string; amount: Money; reason: string }
  | { id: string; type: "loan_health"; loanId: string; asset: string; ltv: number; liquidationLtv: number }
  | { id: string; type: "document_needed"; document: string; person: string };

/* ------------------------------------------------------------------ accounts and wallets */

export interface AccountDetail {
  /** e.g. "Account holder", "IBAN", "Routing number" */
  label: string;
  value: string;
  /** Show in the mono style and allow copying. */
  copy?: boolean;
}

export interface CashAccount {
  id: string;
  name: string;
  currency: string;
  jurisdiction: { code: string; name: string };
  balance: Money;
  status: "active" | "pending";
  /** Local rail details, one group per rail (e.g. "Local transfers", "SWIFT"). */
  rails: { name: string; details: AccountDetail[] }[];
}

export type Region = "americas" | "europe" | "middle_east" | "asia_pacific" | "africa";

/** A named virtual account the business can open (`GET /accounts/products`). */
export interface AccountProduct {
  currency: string;
  region: Region;
  jurisdiction: { code: string; name: string };
  /** Each rail lists the detail fields a payer will be given. */
  rails: { name: string; fields: string[] }[];
  /** Typical time to issue the details, e.g. "About 1 business day". */
  eta: string;
  available: boolean;
  /** True when the business already has an account in this currency. */
  opened: boolean;
}

export interface Holding {
  /** Unique across the business: the account id for cash, `${walletId}:${asset}` for crypto. */
  id: string;
  kind: "cash" | "crypto";
  asset: string;
  balance: Money;
  /** Value in the reporting currency. */
  value: Money;
  /** Cash account name, or the asset code for crypto. */
  name: string;
  /** "United States" for cash, "Treasury wallet · Ethereum" for crypto. */
  place: string;
  accountId?: string;
  walletId?: string;
  chain?: string;
}

export interface Wallet {
  id: string;
  name: string;
  chain: string;
  symbol: string;
  address: string;
  value: Money;
  holdings: Holding[];
  status: "active" | "pending";
}

export interface Listed<T> {
  items: T[];
  total: Money;
}

/** Reporting-currency price of one unit of each asset. */
export type Rates = Record<string, string>;

/* ------------------------------------------------------------------ recipients */

export interface PayoutMethod {
  id: string;
  kind: "bank" | "wallet" | "vectant";
  /** Currency for bank methods, asset for wallets. */
  currency: string;
  chain?: string;
  country?: string;
  /** Masked, ready to show: "SGD account ending 4471". */
  label: string;
  details: AccountDetail[];
}

export interface Recipient {
  id: string;
  name: string;
  type: "business" | "individual";
  /** Contractor, Employee, Supplier, Customer. */
  relationship?: "supplier" | "contractor" | "employee" | "customer";
  email?: string;
  country: string;
  methods: PayoutMethod[];
  lastPaidAt?: string;
  /** Allow-listed: paid before, so no first-use confirmation. */
  verified: boolean;
}

/* ------------------------------------------------------------------ transactions */

export type TransactionKind =
  | "receive" | "send" | "transfer" | "convert" | "card" | "deposit" | "yield" | "loan" | "repayment" | "trade" | "fee";

export type TransactionStatus = "completed" | "processing" | "pending_approval" | "scheduled" | "failed" | "rejected" | "declined";

export type TimelineKey = "created" | "approval" | "approved" | "sent" | "on_its_way" | "arrived" | "failed" | "rejected" | "authorised" | "settled";

export interface TimelineStep {
  key: TimelineKey;
  state: "done" | "now" | "todo" | "fail";
  at?: string;
  /** Extra line, e.g. who approved. Already localised. */
  detail?: string;
}

export interface Approval {
  required: number;
  given: number;
  /** The policy that triggered it, already readable: "Payments above US$10,000 need 2 approvals from Finance". */
  rule: string;
  approvers: { id: string; name: string; decision: "approved" | "rejected" | "waiting"; at?: string }[];
  requestedBy: string;
  /** Whether the signed-in member can approve this one. */
  canApprove: boolean;
}

export interface Transaction {
  id: string;
  kind: TransactionKind;
  status: TransactionStatus;
  /** Signed from the business's point of view. */
  amount: Money;
  /** The other side of a conversion or cross-currency send. */
  counterAmount?: Money;
  counterparty?: string;
  recipientId?: string;
  convert?: { from: string; to: string };
  rate?: string;
  fee?: Money;
  note?: string;
  reference: string;
  cardId?: string;
  cardLast4?: string;
  merchantCategory?: string;
  declineReason?: string;
  failureReason?: string;
  supportRef?: string;
  approval?: Approval;
  account: { id: string; name: string; code?: string };
  timeline: TimelineStep[];
  scheduledFor?: string;
  createdBy: string;
  occurredAt: string;
}

export interface TransactionQuery {
  q?: string;
  kind?: TransactionKind;
  status?: TransactionStatus;
  accountId?: string;
  cardId?: string;
  recipientId?: string;
  cursor?: string;
  limit?: number;
}

export interface Page<T> {
  items: T[];
  nextCursor?: string;
  total: number;
}

/* ------------------------------------------------------------------ quotes and money movement */

export interface QuoteRequest {
  from: string;
  to: string;
  /** Amount of `from` to spend, or of `to` to receive. */
  amount: string;
  side: "send" | "receive";
  /** "internal" moves between own holdings; "external" pays someone else. */
  route: "internal" | "external";
}

export interface Quote {
  id: string;
  send: Money;
  receive: Money;
  fee: Money;
  /** Fee as a fraction, e.g. 0.005. */
  feeRate: number;
  /** Units of `to` per unit of `from`. */
  rate: string;
  /** Arrival, already localised: "Today by 17:00", "Within 1 minute". */
  arrival: string;
  expiresAt: string;
}

export interface SendRequest {
  fromHoldingId: string;
  recipientId?: string;
  methodId?: string;
  /** For a one-off wallet-address send. */
  address?: { chain: string; value: string };
  /** For a payment to one's own holding. */
  toHoldingId?: string;
  amount: Money;
  reference?: string;
  scheduledFor?: string;
}

export interface TransferRequest {
  fromHoldingId: string;
  toHoldingId: string;
  amount: Money;
}

/* ------------------------------------------------------------------ team */

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "active" | "invited" | "suspended";
  limits: { perPayment?: Money; monthly?: Money };
  lastActiveAt?: string;
  joinedAt: string;
}

/* ------------------------------------------------------------------ notifications */

export interface Notification {
  id: string;
  type: "approval" | "payment_sent" | "payment_failed" | "payment_received" | "card_declined" | "loan_health" | "document" | "member_joined";
  title: string;
  body: string;
  /** App path to open, without the locale: "/transactions/t2". */
  href?: string;
  read: boolean;
  at: string;
}

/* ------------------------------------------------------------------ errors */

/** Error bodies from the API. `code` maps to messages in the states namespace. */
export interface Problem {
  code: string;
  supportRef?: string;
  params?: Record<string, string>;
}
