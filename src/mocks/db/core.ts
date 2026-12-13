/**
 * The core of the mock bank: session, accounts, wallets, recipients, members and transactions.
 * Other areas (cards, earn, borrow, trade, …) keep their own stores and use the helpers exported here
 * to move money, so balances and activity stay consistent everywhere.
 */
import Decimal from "decimal.js";
import type {
  AccountDetail, AttentionItem, BusinessSummary, Holding, Me, Member, Notification, Permission, Product,
  Quote, QuoteRequest, Recipient, Role, TimelineStep, Transaction, TransactionKind, TransactionStatus, Verification,
} from "@/lib/api/types";
import { getAsset, type Money } from "@/lib/money";
import { ago, createStore, inDays, localise, newId, newRef, newSupportRef, T, type Lang, type Text } from "./store";

export const REPORTING = "USD";
const m = (amount: string | number, asset: string): Money => ({ amount: new Decimal(amount).toString(), asset });

/* ================================================================== session and scenarios */

export interface Session {
  signedIn: boolean;
  userId: string;
  businessId: string;
  verification: Verification;
  /** The next payment to someone else fails, to show the failure result. */
  failNextPayment: boolean;
  /** Show a brand-new business with nothing in it. */
  empty: boolean;
  onboardingStep: number;
}

const sessionStore = (() => {
  // The session survives reloads and new tabs (localStorage), unlike the bank data.
  const key = "vt-mock:session";
  const seed = (): Session => ({
    signedIn: true, userId: "m_meiling", businessId: "b_harbourline", verification: "approved",
    failNextPayment: false, empty: false, onboardingStep: 0,
  });
  let state: Session | undefined;
  return {
    get(): Session {
      if (!state) {
        try {
          const saved = localStorage.getItem(key);
          state = saved ? { ...seed(), ...JSON.parse(saved) } : seed();
        } catch {
          state = seed();
        }
      }
      return state!;
    },
    set(patch: Partial<Session>) {
      state = { ...this.get(), ...patch };
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch {
        /* ignore */
      }
      return state;
    },
  };
})();

export const session = () => sessionStore.get();
export const updateSession = (patch: Partial<Session>) => sessionStore.set(patch);

/* ================================================================== roles */

const ALL: Permission[] = [
  "accounts.view", "accounts.manage", "payments.view", "payments.initiate", "payments.approve",
  "cards.view", "cards.manage", "cards.issue", "earn.view", "earn.manage", "borrow.view", "borrow.manage",
  "trade.view", "trade.place", "team.view", "team.manage", "settings.view", "settings.manage",
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  owner: ALL,
  admin: ALL.filter((p) => p !== "payments.approve"),
  finance: [
    "accounts.view", "accounts.manage", "payments.view", "payments.initiate", "payments.approve",
    "cards.view", "cards.manage", "cards.issue", "earn.view", "earn.manage", "borrow.view", "trade.view", "team.view", "settings.view",
  ],
  trader: ["accounts.view", "payments.view", "trade.view", "trade.place", "earn.view", "settings.view"],
  cardholder: ["cards.view", "settings.view"],
  viewer: ["accounts.view", "payments.view", "cards.view", "earn.view", "borrow.view", "trade.view", "team.view", "settings.view"],
};

export const ROLE_LABEL: Record<Role, Text> = {
  owner: T("Owner", "所有者"),
  admin: T("Admin", "管理员"),
  finance: T("Finance", "财务"),
  trader: T("Trader", "交易员"),
  cardholder: T("Cardholder", "持卡人"),
  viewer: T("Viewer", "查看者"),
};

/* ================================================================== rates */

/** US dollars per unit. */
export const RATES: Record<string, string> = {
  USD: "1", HKD: "0.128200", EUR: "1.051303", SGD: "0.745101", GBP: "1.2640", AUD: "0.6550", CNY: "0.1375", JPY: "0.006650",
  AED: "0.272294", PHP: "0.017150", NGN: "0.000648", KES: "0.007740", GHS: "0.064500", THB: "0.029300", MYR: "0.224000", IDR: "0.0000615", VND: "0.0000394",
  USDC: "1", ETH: "2857.21", APT: "9",
};
export const toUsd = (money: Money) => new Decimal(money.amount).mul(RATES[money.asset] ?? 1);
export const usdTo = (usd: Decimal.Value, asset: string) => new Decimal(usd).div(RATES[asset] ?? 1);
export const roundTo = (value: Decimal.Value, asset: string) => new Decimal(value).toDecimalPlaces(getAsset(asset).maxDecimals, Decimal.ROUND_DOWN);

/* ================================================================== bank data */

interface AccountRow {
  id: string;
  name: Text;
  currency: string;
  jurisdiction: { code: string; name: Text };
  balance: string;
  status: "active" | "pending";
  rails: { name: Text; details: { label: Text; value: string; copy?: boolean }[] }[];
}

interface WalletRow {
  id: string;
  name: Text;
  chain: string;
  symbol: string;
  address: string;
  balances: Record<string, string>;
  status: "active" | "pending";
}

interface RecipientRow extends Omit<Recipient, "methods"> {
  methods: (Omit<Recipient["methods"][number], "label" | "details"> & { label: Text; details: { label: Text; value: string; copy?: boolean }[] })[];
}

interface ApprovalRow {
  required: number;
  rule: Text;
  requestedById: string;
  approverIds: string[];
  decisions: Record<string, { decision: "approved" | "rejected"; at: string }>;
}

export interface TxRow {
  id: string;
  kind: TransactionKind;
  status: TransactionStatus;
  amount: Money;
  counterAmount?: Money;
  counterparty?: string;
  recipientId?: string;
  convert?: { from: string; to: string };
  rate?: string;
  fee?: Money;
  note?: Text;
  reference: string;
  cardId?: string;
  cardLast4?: string;
  merchantCategory?: Text;
  declineReason?: Text;
  failureReason?: Text;
  supportRef?: string;
  approval?: ApprovalRow;
  holdingId: string;
  /** Set while the payment is moving; it completes on its own after this time. */
  completesAt?: string;
  arrival?: Text;
  scheduledFor?: string;
  createdById: string;
  occurredAt: string;
}

interface Bank {
  accounts: AccountRow[];
  wallets: WalletRow[];
  recipients: RecipientRow[];
  members: Member[];
  transactions: TxRow[];
  notifications: (Omit<Notification, "title" | "body"> & { title: Text; body: Text })[];
  /** Reporting-currency values that other areas own (earn positions, loans). */
  contributions: { invested: string; borrowed: string };
}

const harbourlineName = "Harbourline Logistics (Asia Pacific) Holdings Limited";
export const BUSINESSES: BusinessSummary[] = [
  { id: "b_harbourline", name: harbourlineName, verification: "approved" },
  { id: "b_kestrel", name: "Harbourline Ventures Pte. Ltd.", verification: "in_review" },
];

const holder = (value: string) => ({ label: T("Account holder", "账户名称"), value, copy: true });

function seedBank(): Bank {
  const accounts: AccountRow[] = [
    {
      id: "usd", name: T("Operating", "运营账户"), currency: "USD", jurisdiction: { code: "US", name: T("United States", "美国") },
      balance: "284930.42", status: "active",
      rails: [
        { name: T("ACH and wire (US)", "ACH 与电汇（美国）"), details: [holder(harbourlineName), { label: T("Routing number", "路由号码"), value: "026073150", copy: true }, { label: T("Account number", "账号"), value: "8310 2245 0917", copy: true }, { label: T("Bank", "银行"), value: "Community Federal Savings Bank" }] },
        { name: T("SWIFT (international)", "SWIFT（国际）"), details: [holder(harbourlineName), { label: T("SWIFT / BIC", "SWIFT / BIC"), value: "CMFGUS33", copy: true }, { label: T("Account number", "账号"), value: "8310 2245 0917", copy: true }] },
      ],
    },
    {
      id: "hkd", name: T("Hong Kong payroll", "香港薪资账户"), currency: "HKD", jurisdiction: { code: "HK", name: T("Hong Kong", "中国香港") },
      balance: "1204880", status: "active",
      rails: [{ name: T("FPS and local transfers", "转数快与本地转账"), details: [holder(harbourlineName), { label: T("Bank code", "银行代码"), value: "387", copy: true }, { label: T("Account number", "账号"), value: "720-118934-201", copy: true }, { label: T("FPS ID", "转数快识别码"), value: "1093 4471", copy: true }] }],
    },
    {
      id: "eur", name: T("Europe suppliers", "欧洲供应商账户"), currency: "EUR", jurisdiction: { code: "EU", name: T("Lithuania", "立陶宛") },
      balance: "86410.55", status: "active",
      rails: [{ name: T("SEPA", "SEPA"), details: [holder(harbourlineName), { label: T("IBAN", "IBAN"), value: "LT12 3250 0471 8820 1937", copy: true }, { label: T("BIC", "BIC"), value: "REVOLT21", copy: true }] }],
    },
    {
      id: "sgd", name: T("Singapore reserve", "新加坡储备账户"), currency: "SGD", jurisdiction: { code: "SG", name: T("Singapore", "新加坡") },
      balance: "0", status: "active",
      rails: [{ name: T("FAST and PayNow", "FAST 与 PayNow"), details: [holder(harbourlineName), { label: T("Bank code", "银行代码"), value: "7171", copy: true }, { label: T("Account number", "账号"), value: "885-204917-3", copy: true }, { label: T("PayNow UEN", "PayNow UEN"), value: "201912345K", copy: true }] }],
    },
  ];

  const wallets: WalletRow[] = [
    { id: "w_eth", name: T("Treasury wallet", "资金库钱包"), chain: "Ethereum", symbol: "ETH", address: "0x8f3C9a71D2b04E6c55A1e9Bd3c7f0a4E21d96B7c", balances: { ETH: "112.4", USDC: "250000" }, status: "active" },
    { id: "w_apt", name: T("Aptos wallet", "Aptos 钱包"), chain: "Aptos", symbol: "APT", address: "0x4b1e7d0c9a2f83e6b5d1c07a9e4f2b8d3c6a1e0f97b25d4c8a3e6f1b0d9c2a75", balances: { APT: "1250" }, status: "active" },
  ];

  const bank = (id: string, currency: string, country: string, label: Text, details: RecipientRow["methods"][number]["details"]) => ({ id, kind: "bank" as const, currency, country, label, details });

  const recipients: RecipientRow[] = [
    { id: "r_kestrel", name: "Kestrel Robotics Pte. Ltd.", type: "business", relationship: "customer", email: "ap@kestrel-robotics.sg", country: "SG", verified: true, lastPaidAt: ago(14),
      methods: [bank("pm_kestrel", "SGD", "SG", T("SGD account ending 4471", "SGD 账户，尾号 4471"), [{ label: T("Bank", "银行"), value: "DBS Bank" }, { label: T("Account number", "账号"), value: "072-904-4471", copy: true }])] },
    { id: "r_brightway", name: "Shenzhen Brightway Components Co., Ltd.", type: "business", relationship: "supplier", email: "finance@brightway.cn", country: "HK", verified: true, lastPaidAt: ago(30),
      methods: [bank("pm_brightway", "HKD", "HK", T("HKD account ending 9268", "HKD 账户，尾号 9268"), [{ label: T("Bank", "银行"), value: "HSBC Hong Kong" }, { label: T("Account number", "账号"), value: "004-552-019268-838", copy: true }])] },
    { id: "r_nordwind", name: "Nordwind GmbH", type: "business", relationship: "supplier", email: "buchhaltung@nordwind.de", country: "DE", verified: true, lastPaidAt: ago(2),
      methods: [bank("pm_nordwind", "EUR", "DE", T("IBAN ending 3000", "IBAN 尾号 3000"), [{ label: T("IBAN", "IBAN"), value: "DE89 3704 0044 0532 0130 00", copy: true }, { label: T("BIC", "BIC"), value: "COBADEFFXXX", copy: true }])] },
    { id: "r_amara", name: "Amara Okafor", type: "individual", relationship: "contractor", email: "amara@okafor.studio", country: "US", verified: true, lastPaidAt: ago(3),
      methods: [
        bank("pm_amara", "USD", "US", T("USD account ending 0142", "USD 账户，尾号 0142"), [{ label: T("Routing number", "路由号码"), value: "121000248", copy: true }, { label: T("Account number", "账号"), value: "4410 2290 0142", copy: true }]),
        { id: "pm_amara_w", kind: "wallet", currency: "USDC", chain: "Ethereum", label: T("USDC wallet 0x71C…9A3e", "USDC 钱包 0x71C…9A3e"), details: [{ label: T("Address", "地址"), value: "0x71C7656EC7ab88b098defB751B7401B5f6d89A3e", copy: true }, { label: T("Network", "网络"), value: "Ethereum" }] },
      ] },
    { id: "r_lumen", name: "Lumen Freight Forwarding Ltd", type: "business", relationship: "supplier", email: "billing@lumenfreight.co.uk", country: "GB", verified: true, lastPaidAt: ago(21),
      methods: [bank("pm_lumen", "GBP", "GB", T("GBP account ending 5521", "GBP 账户，尾号 5521"), [{ label: T("Sort code", "银行分行代码"), value: "20-00-00", copy: true }, { label: T("Account number", "账号"), value: "73215521", copy: true }])] },
    { id: "r_chen", name: "Chen Wei", type: "individual", relationship: "employee", email: "chen.wei@harbourline.com", country: "HK", verified: true, lastPaidAt: ago(13),
      methods: [bank("pm_chen", "HKD", "HK", T("HKD account ending 3307", "HKD 账户，尾号 3307"), [{ label: T("Bank", "银行"), value: "Bank of China (Hong Kong)" }, { label: T("Account number", "账号"), value: "012-875-1-003307", copy: true }])] },
    { id: "r_siti", name: "Siti Rahman", type: "individual", relationship: "employee", email: "siti.rahman@harbourline.com", country: "HK", verified: true, lastPaidAt: ago(13),
      methods: [bank("pm_siti", "HKD", "HK", T("HKD account ending 8810", "HKD 账户，尾号 8810"), [{ label: T("Bank", "银行"), value: "Hang Seng Bank" }, { label: T("Account number", "账号"), value: "024-388-218810", copy: true }])] },
  ];

  const members: Member[] = [
    { id: "m_daniel", name: "Daniel Wong", email: "daniel@harbourline.com", role: "owner", status: "active", limits: {}, lastActiveAt: ago(0, 8, 40), joinedAt: ago(420) },
    { id: "m_meiling", name: "Mei Ling Chen", email: "meiling@harbourline.com", role: "finance", status: "active", limits: { perPayment: m(250000, "USD") }, lastActiveAt: ago(0, 9, 30), joinedAt: ago(400) },
    { id: "m_priya", name: "Priya Raman", email: "priya@harbourline.com", role: "finance", status: "active", limits: { perPayment: m(100000, "USD") }, lastActiveAt: ago(1, 17, 5), joinedAt: ago(300) },
    { id: "m_amara", name: "Amara Okafor", email: "amara@okafor.studio", role: "cardholder", status: "active", limits: {}, lastActiveAt: ago(1, 3, 2), joinedAt: ago(120) },
    { id: "m_tomas", name: "Tomás Herrera", email: "tomas@harbourline.com", role: "trader", status: "active", limits: {}, lastActiveAt: ago(0, 7, 55), joinedAt: ago(90) },
    { id: "m_grace", name: "Grace Lim", email: "grace.lim@lim-accounting.hk", role: "viewer", status: "active", limits: {}, lastActiveAt: ago(6), joinedAt: ago(200) },
    { id: "m_kenji", name: "Kenji Sato", email: "kenji@harbourline.com", role: "admin", status: "invited", limits: {}, joinedAt: ago(1) },
  ];

  const transactions: TxRow[] = [
    { id: "t1", kind: "receive", status: "completed", amount: m("42000", "USD"), counterparty: "Kestrel Robotics Pte. Ltd.", recipientId: "r_kestrel", reference: "INV-2026-1187", holdingId: "usd", createdById: "system", occurredAt: ago(0, 9, 14) },
    { id: "t2", kind: "send", status: "pending_approval", amount: m("-97344", "HKD"), counterparty: "Shenzhen Brightway Components Co., Ltd.", recipientId: "r_brightway", fee: m("5", "HKD"), note: T("December components order", "12 月零部件订单"), reference: "PO-88120", holdingId: "hkd", createdById: "m_priya", occurredAt: ago(0, 8, 2),
      approval: { required: 2, rule: T("Payments above US$10,000 need 2 approvals from Finance or the Owner", "超过 10,000 美元的付款需财务或所有者 2 人审批"), requestedById: "m_priya", approverIds: ["m_daniel", "m_meiling"], decisions: { m_daniel: { decision: "approved", at: ago(0, 8, 40) } } } },
    { id: "t3", kind: "convert", status: "completed", amount: m("0.8421", "ETH"), counterAmount: m("-2406.04", "USDC"), convert: { from: "USDC", to: "ETH" }, rate: "0.00035", fee: m("6.01", "USDC"), reference: newRef(), holdingId: "w_eth:ETH", createdById: "m_meiling", occurredAt: ago(1, 16, 40) },
    { id: "t4", kind: "card", status: "completed", amount: m("-3912.77", "USD"), counterparty: "Amazon Web Services", cardId: "c2", cardLast4: "4821", merchantCategory: T("Cloud services", "云服务"), reference: newRef(), holdingId: "usd", createdById: "m_amara", occurredAt: ago(1, 3, 2) },
    { id: "t5", kind: "send", status: "failed", amount: m("-4200", "EUR"), counterparty: "Nordwind GmbH", recipientId: "r_nordwind", fee: m("1", "EUR"), reference: "NW-4471", failureReason: T("The recipient's bank rejected it", "收款银行拒收"), supportRef: "SR-204918", holdingId: "eur", createdById: "m_meiling", occurredAt: ago(2, 11, 30) },
    { id: "t6", kind: "send", status: "completed", amount: m("-6500", "USD"), counterparty: "Amara Okafor", recipientId: "r_amara", note: T("Contractor payout", "承包商付款"), reference: "NOV-DESIGN", holdingId: "usd", createdById: "m_meiling", occurredAt: ago(3, 15, 5) },
    { id: "t7", kind: "card", status: "completed", amount: m("-1280", "USD"), counterparty: "Figma", cardId: "c3", cardLast4: "2250", merchantCategory: T("Software", "软件"), reference: newRef(), holdingId: "usd", createdById: "m_priya", occurredAt: ago(4, 10, 12) },
    { id: "t8", kind: "transfer", status: "completed", amount: m("-50000", "USD"), counterAmount: m("50000", "USDC"), convert: { from: "USD", to: "USDC" }, rate: "1", fee: m("0", "USD"), reference: newRef(), holdingId: "usd", createdById: "m_meiling", occurredAt: ago(5, 14, 20) },
    { id: "t9", kind: "receive", status: "completed", amount: m("186400", "HKD"), counterparty: "Pacific Rim Retail Ltd", reference: "HK-REM-3381", holdingId: "hkd", createdById: "system", occurredAt: ago(6, 10, 3) },
    { id: "t10", kind: "send", status: "completed", amount: m("-38250", "HKD"), counterparty: "Chen Wei", recipientId: "r_chen", note: T("November salary", "11 月薪资"), reference: "PAY-NOV", holdingId: "hkd", createdById: "m_meiling", occurredAt: ago(13, 9, 0) },
    { id: "t11", kind: "send", status: "completed", amount: m("-34600", "HKD"), counterparty: "Siti Rahman", recipientId: "r_siti", note: T("November salary", "11 月薪资"), reference: "PAY-NOV", holdingId: "hkd", createdById: "m_meiling", occurredAt: ago(13, 9, 0) },
    { id: "t12", kind: "card", status: "declined", amount: m("-899", "USD"), counterparty: "Delta Air Lines", cardId: "c4", cardLast4: "0937", merchantCategory: T("Airlines", "航空公司"), declineReason: T("Card is frozen", "卡片已冻结"), reference: newRef(), holdingId: "usd", createdById: "m_daniel", occurredAt: ago(7, 18, 44) },
    { id: "t13", kind: "send", status: "scheduled", amount: m("-12400", "GBP"), counterparty: "Lumen Freight Forwarding Ltd", recipientId: "r_lumen", note: T("Monthly freight retainer", "每月货运服务费"), reference: "LUMEN-JAN", holdingId: "usd", scheduledFor: inDays(5), createdById: "m_meiling", occurredAt: ago(1, 11, 0) },
    { id: "t14", kind: "receive", status: "completed", amount: m("25000", "USDC"), counterparty: "0x2a9F…c41B", reference: newRef(), holdingId: "w_eth:USDC", createdById: "system", occurredAt: ago(9, 22, 15) },
    { id: "t15", kind: "send", status: "pending_approval", amount: m("-18500", "USD"), counterparty: "Lumen Freight Forwarding Ltd", recipientId: "r_lumen", fee: m("4", "USD"), note: T("Q4 customs clearance", "第四季度清关费用"), reference: "LUMEN-Q4", holdingId: "usd", createdById: "m_priya", occurredAt: ago(0, 7, 31),
      approval: { required: 2, rule: T("Payments above US$10,000 need 2 approvals from Finance or the Owner", "超过 10,000 美元的付款需财务或所有者 2 人审批"), requestedById: "m_priya", approverIds: ["m_daniel", "m_meiling"], decisions: {} } },
  ];

  const notifications: Bank["notifications"] = [
    { id: "n1", type: "approval", title: T("2 payments need your approval", "2 笔付款待您审批"), body: T("Priya Raman sent them for approval this morning.", "Priya Raman 今天上午提交了审批。"), href: "/payments/approvals", read: false, at: ago(0, 8, 2) },
    { id: "n2", type: "payment_received", title: T("US$42,000.00 received", "已收到 US$42,000.00"), body: T("From Kestrel Robotics Pte. Ltd. into Operating.", "来自 Kestrel Robotics Pte. Ltd.，存入运营账户。"), href: "/transactions/t1", read: false, at: ago(0, 9, 14) },
    { id: "n3", type: "loan_health", title: T("Loan health needs attention", "贷款健康度需留意"), body: T("Your ETH-backed loan is at 68% loan-to-value.", "您的 ETH 抵押贷款的贷款价值比为 68%。"), href: "/borrow", read: false, at: ago(0, 6, 0) },
    { id: "n4", type: "payment_failed", title: T("Payment to Nordwind GmbH failed", "向 Nordwind GmbH 的付款失败"), body: T("No money left your account. Check the IBAN and try again.", "资金未从您的账户扣除。请核对 IBAN 后重试。"), href: "/transactions/t5", read: true, at: ago(2, 11, 31) },
    { id: "n5", type: "card_declined", title: T("Card payment declined", "卡片付款被拒"), body: T("Delta Air Lines, US$899.00, on the frozen card ending 0937.", "Delta Air Lines，US$899.00，尾号 0937 的卡片已冻结。"), href: "/transactions/t12", read: true, at: ago(7, 18, 44) },
  ];

  return { accounts, wallets, recipients, members, transactions, notifications, contributions: { invested: "170350", borrowed: "-120000" } };
}

export const bankStore = createStore("bank", seedBank);
export const bank = () => bankStore.get();
export const saveBank = () => bankStore.save();

/* ================================================================== members and current user */

export const currentMember = () => bank().members.find((x) => x.id === session().userId) ?? bank().members[1];
export const memberName = (id: string) => (id === "system" ? "Vectant" : (bank().members.find((x) => x.id === id)?.name ?? "—"));
export const can = (permission: Permission) => ROLE_PERMISSIONS[currentMember().role].includes(permission);

/* ================================================================== holdings */

export function holdings(): Holding[] {
  const b = bank();
  const cash: Holding[] = b.accounts.map((a) => ({
    id: a.id, kind: "cash", asset: a.currency, balance: m(a.balance, a.currency), value: m(toUsd(m(a.balance, a.currency)).toFixed(2), REPORTING),
    name: a.name as unknown as string, place: a.jurisdiction.name as unknown as string, accountId: a.id,
  }));
  const crypto: Holding[] = b.wallets.flatMap((w) =>
    Object.entries(w.balances).map(([asset, balance]) => ({
      id: `${w.id}:${asset}`, kind: "crypto" as const, asset, balance: m(balance, asset), value: m(toUsd(m(balance, asset)).toFixed(2), REPORTING),
      name: asset, place: T(`${w.name.en} · ${w.chain}`, `${w.name.zh} · ${w.chain}`) as unknown as string, walletId: w.id, chain: w.chain,
    })),
  );
  return [...cash, ...crypto];
}

export const holding = (id: string) => holdings().find((h) => h.id === id);

/** Changes a holding's balance. Throws if it would go below zero. */
export function adjust(holdingId: string, delta: Decimal.Value) {
  const b = bank();
  const [walletId, asset] = holdingId.split(":");
  if (asset) {
    const w = b.wallets.find((x) => x.id === walletId);
    if (!w) throw new Error(`No wallet ${walletId}`);
    const next = new Decimal(w.balances[asset] ?? 0).plus(delta);
    if (next.isNegative()) throw new Error("insufficient_funds");
    w.balances[asset] = next.toString();
  } else {
    const a = b.accounts.find((x) => x.id === holdingId);
    if (!a) throw new Error(`No account ${holdingId}`);
    const next = new Decimal(a.balance).plus(delta);
    if (next.isNegative()) throw new Error("insufficient_funds");
    a.balance = next.toString();
  }
  saveBank();
}

export const available = (holdingId: string) => new Decimal(holding(holdingId)?.balance.amount ?? 0);

/** Lets other areas report what they hold for the Home split. Values are in the reporting currency. */
export function setContribution(key: "invested" | "borrowed", usd: Decimal.Value) {
  bank().contributions[key] = new Decimal(usd).toFixed(2);
  saveBank();
}

/* ================================================================== quotes */

const FEE_RATE = { internal: 0.0025, external: 0.005, crypto: 0.0025 };

export function quote(req: QuoteRequest, lang: Lang): Quote {
  const fromAsset = getAsset(req.from);
  const toAsset = getAsset(req.to);
  const same = req.from === req.to;
  const cryptoInvolved = fromAsset.kind !== "fiat" || toAsset.kind !== "fiat";
  const feeRate = same ? (req.route === "external" ? 0 : 0) : cryptoInvolved ? FEE_RATE.crypto : req.route === "internal" ? FEE_RATE.internal : FEE_RATE.external;
  const flatFee = req.route === "external" && fromAsset.kind === "fiat" ? usdTo(same ? 0 : 0, req.from) : new Decimal(0);
  const rate = usdTo(new Decimal(RATES[req.from] ?? 1), req.to); // `to` per `from`

  let send: Decimal;
  let receive: Decimal;
  const amount = new Decimal(req.amount || 0);
  if (req.side === "send") {
    send = amount;
    receive = send.mul(1 - feeRate).minus(flatFee).mul(rate);
  } else {
    receive = amount;
    send = receive.div(rate).plus(flatFee).div(1 - feeRate);
  }
  const fee = send.mul(feeRate).plus(flatFee);
  const minutes = new Date().getHours() < 16;
  const arrival =
    req.route === "internal"
      ? T("Instantly", "即时到账")
      : fromAsset.kind !== "fiat"
        ? T("Within 2 minutes", "2 分钟内")
        : minutes
          ? T("Today by 17:00", "今天 17:00 前")
          : T("Tomorrow by 12:00", "明天 12:00 前");

  return {
    id: newId("q"),
    send: m(roundTo(Decimal.max(send, 0), req.from).toFixed(), req.from),
    receive: m(roundTo(Decimal.max(receive, 0), req.to).toFixed(), req.to),
    fee: m(roundTo(fee, req.from).toFixed(), req.from),
    feeRate,
    rate: rate.toSignificantDigits(8).toString(),
    arrival: arrival[lang],
    expiresAt: new Date(Date.now() + (cryptoInvolved ? 24_000 : 60_000)).toISOString(),
  };
}

/* ================================================================== transactions */

const APPROVAL_THRESHOLD_USD = 10000;

export function addTransaction(row: Omit<TxRow, "id" | "reference" | "occurredAt" | "createdById"> & Partial<Pick<TxRow, "id" | "reference" | "occurredAt" | "createdById">>) {
  const tx: TxRow = { id: newId("t"), reference: newRef(), occurredAt: new Date().toISOString(), createdById: session().userId, ...row };
  bank().transactions.unshift(tx);
  saveBank();
  return tx;
}

export function notify(n: Omit<Bank["notifications"][number], "id" | "read" | "at">) {
  bank().notifications.unshift({ id: newId("n"), read: false, at: new Date().toISOString(), ...n });
  saveBank();
}

/** Moves payments along: anything "processing" completes once its time has come. */
export function tick() {
  const now = Date.now();
  let changed = false;
  for (const tx of bank().transactions) {
    if (tx.status === "processing" && tx.completesAt && Date.parse(tx.completesAt) <= now) {
      tx.status = "completed";
      changed = true;
    }
  }
  if (changed) saveBank();
}

export class MockError extends Error {
  constructor(public status: number, public code: string, public supportRef?: string) {
    super(code);
  }
}

export function send(req: import("@/lib/api/types").SendRequest) {
  const b = bank();
  const from = holding(req.fromHoldingId);
  if (!from) throw new MockError(404, "not_found");
  if (!can("payments.initiate")) throw new MockError(403, "forbidden");
  const amount = new Decimal(req.amount.amount);
  if (amount.lte(0)) throw new MockError(422, "invalid_amount");
  if (amount.gt(from.balance.amount)) throw new MockError(422, "insufficient_funds");

  const recipient = req.recipientId ? b.recipients.find((r) => r.id === req.recipientId) : undefined;
  const method = recipient?.methods.find((x) => x.id === req.methodId) ?? recipient?.methods[0];
  const toAsset = method?.currency ?? (req.address ? (from.kind === "crypto" ? from.asset : "USDC") : from.asset);
  const q = quote({ from: from.asset, to: toAsset, amount: amount.toString(), side: "send", route: "external" }, "en");
  const counterparty = recipient?.name ?? (req.address ? `${req.address.value.slice(0, 6)}…${req.address.value.slice(-4)}` : "—");
  const needsApproval = toUsd(req.amount).gt(APPROVAL_THRESHOLD_USD) && currentMember().role !== "owner";
  const base = {
    kind: "send" as const, amount: m(amount.neg().toString(), from.asset), counterAmount: toAsset !== from.asset ? q.receive : undefined,
    counterparty, recipientId: recipient?.id, fee: q.fee, rate: toAsset !== from.asset ? q.rate : undefined,
    note: req.reference ? T(req.reference, req.reference) : undefined, reference: req.reference || newRef(), holdingId: from.id,
    arrival: T(q.arrival, quote({ from: from.asset, to: toAsset, amount: "1", side: "send", route: "external" }, "zh").arrival),
  };

  if (req.scheduledFor) {
    return addTransaction({ ...base, status: "scheduled", scheduledFor: req.scheduledFor });
  }
  if (needsApproval) {
    const me = currentMember();
    const approverIds = b.members.filter((x) => x.id !== me.id && x.status === "active" && (x.role === "owner" || x.role === "finance")).map((x) => x.id);
    const tx = addTransaction({
      ...base, status: "pending_approval",
      approval: { required: Math.min(2, approverIds.length), rule: T("Payments above US$10,000 need 2 approvals from Finance or the Owner", "超过 10,000 美元的付款需财务或所有者 2 人审批"), requestedById: me.id, approverIds, decisions: {} },
    });
    notify({ type: "approval", title: T("A payment needs approval", "有一笔付款待审批"), body: T(`${counterparty}, requested by ${me.name}.`, `${counterparty}，由 ${me.name} 提交。`), href: `/transactions/${tx.id}` });
    return tx;
  }
  if (session().failNextPayment) {
    updateSession({ failNextPayment: false });
    return addTransaction({ ...base, status: "failed", failureReason: T("The recipient's bank couldn't accept it right now", "收款银行暂时无法入账"), supportRef: newSupportRef() });
  }
  adjust(from.id, amount.neg());
  return addTransaction({ ...base, status: "processing", completesAt: new Date(Date.now() + 15_000).toISOString() });
}

export function transfer(req: import("@/lib/api/types").TransferRequest) {
  const from = holding(req.fromHoldingId);
  const to = holding(req.toHoldingId);
  if (!from || !to) throw new MockError(404, "not_found");
  const amount = new Decimal(req.amount.amount);
  if (amount.lte(0)) throw new MockError(422, "invalid_amount");
  if (amount.gt(from.balance.amount)) throw new MockError(422, "insufficient_funds");
  const q = quote({ from: from.asset, to: to.asset, amount: amount.toString(), side: "send", route: "internal" }, "en");
  adjust(from.id, amount.neg());
  adjust(to.id, q.receive.amount);
  const kind = from.asset === to.asset ? "transfer" : "convert";
  return addTransaction({
    kind, status: "completed", amount: q.receive, counterAmount: m(amount.neg().toString(), from.asset),
    convert: from.asset !== to.asset ? { from: from.asset, to: to.asset } : undefined, rate: q.rate, fee: q.fee, holdingId: to.id,
  });
}

export function decide(id: string, decision: "approved" | "rejected") {
  const tx = bank().transactions.find((x) => x.id === id);
  if (!tx?.approval || tx.status !== "pending_approval") throw new MockError(409, "not_pending");
  const me = currentMember();
  if (!tx.approval.approverIds.includes(me.id) || tx.approval.decisions[me.id]) throw new MockError(403, "forbidden");
  tx.approval.decisions[me.id] = { decision, at: new Date().toISOString() };
  const given = Object.values(tx.approval.decisions).filter((d) => d.decision === "approved").length;
  if (decision === "rejected") {
    tx.status = "rejected";
  } else if (given >= tx.approval.required) {
    try {
      adjust(tx.holdingId, new Decimal(tx.amount.amount));
      tx.status = "processing";
      tx.completesAt = new Date(Date.now() + 15_000).toISOString();
    } catch {
      tx.status = "failed";
      tx.failureReason = T("There wasn't enough money in the account when it was approved", "审批通过时账户余额不足");
      tx.supportRef = newSupportRef();
    }
  }
  saveBank();
  return tx;
}

/** Shapes a stored transaction for the API, from the signed-in member's point of view. */
export function viewTransaction(tx: TxRow, lang: Lang): Transaction {
  const hold = holding(tx.holdingId);
  const accountName = hold ? (hold.kind === "cash" ? (hold.name as unknown as Text) : T(`${(hold.place as unknown as Text).en.split(" · ")[0]}`, `${(hold.place as unknown as Text).zh.split(" · ")[0]}`)) : T("—", "—");
  const me = currentMember();
  const approval = tx.approval
    ? {
        required: tx.approval.required,
        given: Object.values(tx.approval.decisions).filter((d) => d.decision === "approved").length,
        rule: tx.approval.rule,
        requestedBy: memberName(tx.approval.requestedById),
        approvers: tx.approval.approverIds.map((id) => ({ id, name: memberName(id), decision: tx.approval!.decisions[id]?.decision ?? ("waiting" as const), at: tx.approval!.decisions[id]?.at })),
        canApprove: tx.status === "pending_approval" && tx.approval.approverIds.includes(me.id) && !tx.approval.decisions[me.id] && can("payments.approve"),
      }
    : undefined;

  const timeline: TimelineStep[] = [];
  const created: TimelineStep = { key: "created", state: "done", at: tx.occurredAt, detail: tx.createdById === "system" ? undefined : memberName(tx.createdById) };
  if (tx.kind === "send") {
    timeline.push(created);
    if (tx.approval) {
      const lastApproval = Object.values(tx.approval.decisions).map((d) => d.at).sort().pop();
      timeline.push({
        key: tx.status === "rejected" ? "rejected" : "approval",
        state: tx.status === "pending_approval" ? "now" : tx.status === "rejected" ? "fail" : "done",
        at: tx.status === "pending_approval" ? undefined : lastApproval,
        detail: approval && `${approval.given}/${approval.required}`,
      });
    }
    if (tx.status === "scheduled") timeline.push({ key: "sent", state: "todo", at: tx.scheduledFor });
    else if (tx.status === "failed") timeline.push({ key: "failed", state: "fail", at: tx.occurredAt, detail: tx.failureReason?.[lang] });
    else if (tx.status !== "rejected") {
      const moving = tx.status === "processing";
      const waiting = tx.status === "pending_approval";
      timeline.push({ key: "sent", state: waiting ? "todo" : "done", at: waiting ? undefined : tx.occurredAt });
      timeline.push({ key: "on_its_way", state: waiting ? "todo" : moving ? "now" : "done" });
      timeline.push({ key: "arrived", state: tx.status === "completed" ? "done" : "todo", detail: tx.status === "completed" ? undefined : tx.arrival?.[lang] });
    }
  } else if (tx.kind === "card") {
    timeline.push({ key: "authorised", state: tx.status === "declined" ? "fail" : "done", at: tx.occurredAt, detail: tx.declineReason?.[lang] });
    if (tx.status !== "declined") timeline.push({ key: "settled", state: tx.status === "completed" ? "done" : "now" });
  } else {
    timeline.push(created, { key: "arrived", state: "done", at: tx.occurredAt });
  }

  return localise(
    {
      id: tx.id, kind: tx.kind, status: tx.status, amount: tx.amount, counterAmount: tx.counterAmount, counterparty: tx.counterparty,
      recipientId: tx.recipientId, convert: tx.convert, rate: tx.rate, fee: tx.fee, note: tx.note, reference: tx.reference,
      cardId: tx.cardId, cardLast4: tx.cardLast4, merchantCategory: tx.merchantCategory, declineReason: tx.declineReason,
      failureReason: tx.failureReason, supportRef: tx.supportRef, approval,
      account: { id: tx.holdingId, name: accountName, code: hold?.kind === "cash" ? hold.asset : undefined },
      timeline, scheduledFor: tx.scheduledFor, createdBy: memberName(tx.createdById), occurredAt: tx.occurredAt,
    },
    lang,
  ) as Transaction;
}

/* ================================================================== me, summary, attention */

const PRODUCTS: Product[] = ["accounts", "payments", "cards", "earn", "borrow", "trade", "qrPay"];

export function me(lang: Lang): Me {
  const member = currentMember();
  const s = session();
  const business = BUSINESSES.find((x) => x.id === s.businessId) ?? BUSINESSES[0];
  const approvalsWaiting = bank().transactions.filter((tx) => viewTransaction(tx, lang).approval?.canApprove).length;
  return {
    user: { id: member.id, name: member.name, givenName: member.name.split(" ").slice(0, member.name.split(" ").length > 2 ? 2 : 1).join(" "), email: member.email, role: member.role, roleLabel: ROLE_LABEL[member.role][lang] },
    business: { ...business, verification: business.id === "b_harbourline" ? s.verification : business.verification },
    businesses: BUSINESSES.map((x) => (x.id === "b_harbourline" ? { ...x, verification: s.verification } : x)),
    permissions: s.verification === "approved" ? ROLE_PERMISSIONS[member.role] : ROLE_PERMISSIONS[member.role].filter((p) => !p.endsWith(".initiate") && !p.endsWith(".issue") && !p.endsWith(".place")),
    capabilities: { products: PRODUCTS, currencies: ["USD", "HKD", "EUR", "SGD", "GBP"], chains: ["Ethereum", "Aptos"], qrRegions: ["SG", "HK"] },
    preferences: { reportingCurrency: REPORTING, timeZone: "Asia/Hong_Kong" },
    counts: { approvalsWaiting, notificationsUnread: bank().notifications.filter((n) => !n.read).length },
  };
}

/** Lets the borrow area count crypto pledged as loan collateral: it has left the wallet but still belongs to the business. */
let pledgedValue: () => Decimal.Value = () => 0;
export const setPledgedValue = (fn: () => Decimal.Value) => {
  pledgedValue = fn;
};

export function summary() {
  const h = holdings();
  const sum = (kind: "cash" | "crypto") => h.filter((x) => x.kind === kind).reduce((acc, x) => acc.plus(x.value.amount), new Decimal(0));
  const cash = sum("cash");
  const crypto = sum("crypto").plus(pledgedValue());
  const { invested, borrowed } = bank().contributions;
  const total = cash.plus(crypto).plus(invested).plus(borrowed);
  return {
    reportingCurrency: REPORTING,
    total: m(total.toFixed(2), REPORTING),
    monthChange: m("18204.10", REPORTING),
    split: { cash: m(cash.toFixed(2), REPORTING), crypto: m(crypto.toFixed(2), REPORTING), invested: m(invested, REPORTING), borrowed: m(borrowed, REPORTING) },
  };
}

/** Lets the borrow area replace the loan warning with live loan data. */
let loanAttention: () => AttentionItem[] = () => [{ id: "a_loan", type: "loan_health", loanId: "l1", asset: "ETH", ltv: 0.68, liquidationLtv: 0.85 }];
export const setLoanAttention = (fn: () => AttentionItem[]) => {
  loanAttention = fn;
};

export function attention(lang: Lang): AttentionItem[] {
  const txs = bank().transactions.map((tx) => viewTransaction(tx, lang));
  const approvals = txs.filter((tx) => tx.approval?.canApprove);
  const failed = txs.filter((tx) => tx.status === "failed" && tx.kind === "send" && Date.now() - Date.parse(tx.occurredAt) < 7 * 86_400_000);
  const items: AttentionItem[] = [];
  if (approvals.length) {
    items.push({ id: "a_approvals", type: "approvals", count: approvals.length, sample: { amount: { ...approvals[0].amount, amount: new Decimal(approvals[0].amount.amount).abs().toString() }, counterparty: approvals[0].counterparty ?? "" } });
  }
  for (const tx of failed.slice(0, 2)) {
    items.push({ id: `a_${tx.id}`, type: "payment_failed", transactionId: tx.id, counterparty: tx.counterparty ?? "", amount: { ...tx.amount, amount: new Decimal(tx.amount.amount).abs().toString() }, reason: tx.failureReason ?? "" });
  }
  if (can("borrow.view")) items.push(...loanAttention());
  items.push(localise({ id: "a_doc", type: "document_needed" as const, document: T("Proof of address", "地址证明"), person: "Daniel Wong" }, lang));
  return items;
}

/* ================================================================== cash flow (illustrative history) */

const FLOW = {
  "30d": { in: [62, 48, 91, 74], out: [41, 55, 38, 63], totalIn: "275400", totalOut: "197120" },
  "90d": { in: [318, 402, 275], out: [286, 331, 197], totalIn: "995210", totalOut: "814630" },
  "12m": { in: [210, 244, 198, 265, 301, 280, 322, 296, 340, 318, 402, 275], out: [188, 201, 214, 230, 262, 255, 270, 301, 288, 286, 331, 197], totalIn: "3451900", totalOut: "3023400" },
} as const;

export function cashflow(period: keyof typeof FLOW) {
  const f = FLOW[period];
  const n = f.in.length;
  const weekly = period === "30d";
  const points = f.in.map((value, i) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    if (weekly) d.setDate(d.getDate() - d.getDay() + 1 - 7 * (n - 1 - i));
    else d.setMonth(d.getMonth() - (n - 1 - i), 1);
    return { start: d.toISOString(), in: m(value * 1000, REPORTING), out: m(f.out[i] * 1000, REPORTING) };
  });
  return { period, granularity: weekly ? "week" : "month", points, totalIn: m(f.totalIn, REPORTING), totalOut: m(f.totalOut, REPORTING) };
}

/* ================================================================== shapes for the API */

export const viewAccount = (a: AccountRow, lang: Lang) =>
  localise({ id: a.id, name: a.name, currency: a.currency, jurisdiction: a.jurisdiction, balance: m(a.balance, a.currency), status: a.status, rails: a.rails }, lang);

export function viewWallet(w: WalletRow, lang: Lang) {
  const hs = holdings().filter((h) => h.walletId === w.id);
  const value = hs.reduce((acc, h) => acc.plus(h.value.amount), new Decimal(0));
  return localise({ id: w.id, name: w.name, chain: w.chain, symbol: w.symbol, address: w.address, value: m(value.toFixed(2), REPORTING), holdings: hs, status: w.status }, lang);
}

export const viewRecipient = (r: RecipientRow, lang: Lang) => localise(r, lang) as unknown as Recipient;

export type { AccountRow, WalletRow, RecipientRow, AccountDetail };
