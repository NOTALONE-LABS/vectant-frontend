import Decimal from "decimal.js";
import type { CardControl, CardControlKey, CardType, IssueCardRequest, PayCard } from "@/features/cards/types";
import { bank, can, currentMember, holding, memberName, MockError, saveBank, session, type TxRow } from "./core";
import { ago, createStore, inDays, localise, newId, T, type Lang, type Text } from "./store";

/**
 * The cards area's slice of the mock bank: cards c1–c4 from the prototype.
 * Card payments live with the other transactions in the core bank, so they also
 * appear in Activity and open on the transaction page.
 */

interface CardRow {
  id: string;
  label: Text;
  holderId: string;
  type: CardType;
  last4: string;
  expiry: string;
  status: "active" | "frozen";
  spent: string;
  monthlyLimit: string;
  perPaymentLimit: string;
  holdingId: string;
  controls: Record<Exclude<CardControlKey, "gambling">, boolean>;
  delivery?: { address: Text; arrivesBy: string };
  /** The full number and security code. Only ever leave through the reveal endpoint. */
  number: string;
  cvc: string;
  createdAt: string;
}

const usd = (amount: string | number) => ({ amount: new Decimal(amount).toString(), asset: "USD" });

const CARD_PAYMENTS: TxRow[] = [
  { id: "tc1", kind: "card", status: "completed", amount: usd("-1284"), counterparty: "Cathay Pacific", cardId: "c1", cardLast4: "7716", merchantCategory: T("Airlines", "航空公司"), reference: "CX-88412", holdingId: "w_eth:USDC", createdById: "m_meiling", occurredAt: ago(3, 14, 20) },
  { id: "tc2", kind: "card", status: "declined", amount: usd("-6120"), counterparty: "Grand Hyatt Singapore", cardId: "c1", cardLast4: "7716", merchantCategory: T("Hotels", "酒店"), declineReason: T("Over the per-payment limit", "超出单笔限额"), reference: "GH-20931", holdingId: "w_eth:USDC", createdById: "m_meiling", occurredAt: ago(8, 21, 5) },
  { id: "tc3", kind: "card", status: "completed", amount: usd("-456"), counterparty: "Google Workspace", cardId: "c1", cardLast4: "7716", merchantCategory: T("Software", "软件"), reference: "GW-11873", holdingId: "w_eth:USDC", createdById: "m_meiling", occurredAt: ago(10, 6, 0) },
  { id: "tc4", kind: "card", status: "completed", amount: usd("-192"), counterparty: "Notion Labs", cardId: "c2", cardLast4: "4821", merchantCategory: T("Software", "软件"), reference: "NT-55120", holdingId: "w_eth:USDC", createdById: "m_amara", occurredAt: ago(6, 2, 40) },
  { id: "tc5", kind: "card", status: "completed", amount: usd("-4200"), counterparty: "LinkedIn Ads", cardId: "c3", cardLast4: "2250", merchantCategory: T("Advertising", "广告"), reference: "LI-30418", holdingId: "w_eth:USDC", createdById: "m_priya", occurredAt: ago(2, 9, 15) },
  { id: "tc6", kind: "card", status: "completed", amount: usd("-3800"), counterparty: "Google Ads", cardId: "c3", cardLast4: "2250", merchantCategory: T("Advertising", "广告"), reference: "GA-77260", holdingId: "w_eth:USDC", createdById: "m_priya", occurredAt: ago(5, 11, 30) },
];

/** Puts the card payments into the shared transaction list once, keeping it newest first. */
function addCardPayments() {
  const txs = bank().transactions;
  const missing = CARD_PAYMENTS.filter((p) => !txs.some((tx) => tx.id === p.id));
  if (!missing.length) return;
  txs.push(...missing.map((p) => structuredClone(p)));
  txs.sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));
  saveBank();
}

const controls = (online: boolean, abroad: boolean, atm: boolean) => ({ online, abroad, atm });

function seedCards(): { cards: CardRow[] } {
  addCardPayments();
  return {
    cards: [
      { id: "c1", label: T("Company card", "公司卡"), holderId: "m_meiling", type: "physical", last4: "7716", expiry: "11/29", status: "active", spent: "18240.5", monthlyLimit: "50000", perPaymentLimit: "5000", holdingId: "w_eth:USDC", controls: controls(true, true, false), number: "4539671200487716", cvc: "418", createdAt: ago(380) },
      { id: "c2", label: T("Cloud and software", "云服务与软件"), holderId: "m_amara", type: "virtual", last4: "4821", expiry: "09/29", status: "active", spent: "3912.77", monthlyLimit: "5000", perPaymentLimit: "4000", holdingId: "w_eth:USDC", controls: controls(true, true, false), number: "4539671200914821", cvc: "207", createdAt: ago(110) },
      { id: "c3", label: T("Marketing", "市场推广"), holderId: "m_priya", type: "virtual", last4: "2250", expiry: "03/30", status: "active", spent: "9870", monthlyLimit: "10000", perPaymentLimit: "5000", holdingId: "w_eth:USDC", controls: controls(true, true, false), number: "4539671200332250", cvc: "961", createdAt: ago(240) },
      { id: "c4", label: T("Travel", "差旅"), holderId: "m_daniel", type: "physical", last4: "0937", expiry: "02/28", status: "frozen", spent: "0", monthlyLimit: "20000", perPaymentLimit: "8000", holdingId: "w_eth:USDC", controls: controls(true, true, true), number: "4539671200760937", cvc: "553", createdAt: ago(400) },
    ],
  };
}

export const cardsStore = createStore("cards", seedCards);
const state = () => {
  const s = cardsStore.get();
  addCardPayments();
  return s;
};

/* ---------------------------------------------------------------- access */

/** Cardholders only see their own cards; everyone else with access sees all of them. */
const seesAll = () => currentMember().role !== "cardholder";
const isHolder = (c: CardRow) => c.holderId === session().userId;

export function visibleCards() {
  if (!can("cards.view")) throw new MockError(403, "forbidden");
  if (session().empty) return [];
  return state().cards.filter((c) => seesAll() || isHolder(c));
}

export function findCard(id: string) {
  const card = visibleCards().find((c) => c.id === id);
  if (!card) throw new MockError(404, "not_found");
  return card;
}

const canManage = () => can("cards.manage");
const canFreeze = (c: CardRow) => canManage() || isHolder(c);

/* ---------------------------------------------------------------- views */

const firstOfNextMonth = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + 1, 1, 0, 0, 0).toISOString();
};

export function viewCard(c: CardRow, lang: Lang): PayCard {
  const h = holding(c.holdingId);
  const list: CardControl[] = [
    { key: "online", on: c.controls.online },
    { key: "abroad", on: c.controls.abroad },
    { key: "atm", on: c.controls.atm },
    { key: "gambling", on: false, locked: true },
  ];
  return localise(
    {
      id: c.id, label: c.label, holder: { id: c.holderId, name: memberName(c.holderId) }, type: c.type, last4: c.last4, expiry: c.expiry, status: c.status,
      spent: usd(c.spent), monthlyLimit: usd(c.monthlyLimit), perPaymentLimit: usd(c.perPaymentLimit), resetsOn: firstOfNextMonth(),
      funding: { holdingId: c.holdingId, asset: h?.asset ?? "USD", place: (h?.place ?? T("—", "—")) as unknown as Text },
      controls: list, delivery: c.delivery, createdAt: c.createdAt,
      can: { manage: canManage(), freeze: canFreeze(c), reveal: canManage() || isHolder(c) },
    },
    lang,
  ) as PayCard;
}

export function listCards(lang: Lang) {
  const cards = visibleCards();
  const spent = cards.reduce((sum, c) => sum.plus(c.spent), new Decimal(0));
  const fundingHolding = holding(cards[0]?.holdingId ?? "w_eth:USDC");
  return {
    items: cards.map((c) => viewCard(c, lang)),
    summary: {
      spent: usd(spent.toFixed(2)),
      active: cards.filter((c) => c.status === "active").length,
      total: cards.length,
      funding: fundingHolding?.balance,
    },
  };
}

/* ---------------------------------------------------------------- changes */

export function setFrozen(id: string, frozen: boolean) {
  const card = findCard(id);
  if (!canFreeze(card)) throw new MockError(403, "forbidden");
  card.status = frozen ? "frozen" : "active";
  cardsStore.save();
  return card;
}

export function setLimits(id: string, monthly: string, perPayment: string) {
  if (!canManage()) throw new MockError(403, "forbidden");
  const card = findCard(id);
  const m = new Decimal(monthly || 0);
  const p = new Decimal(perPayment || 0);
  if (m.lte(0) || p.lte(0) || p.gt(m)) throw new MockError(422, "invalid_amount");
  card.monthlyLimit = m.toString();
  card.perPaymentLimit = p.toString();
  cardsStore.save();
  return card;
}

export function setControl(id: string, key: CardControlKey, on: boolean) {
  if (!canManage()) throw new MockError(403, "forbidden");
  if (key === "gambling") throw new MockError(403, "forbidden");
  const card = findCard(id);
  card.controls[key] = on;
  cardsStore.save();
  return card;
}

export function reveal(id: string) {
  const card = findCard(id);
  if (!(canManage() || isHolder(card)) || card.status === "frozen") throw new MockError(403, "forbidden");
  return { number: card.number.replace(/(\d{4})(?=\d)/g, "$1 "), expiry: card.expiry, cvc: card.cvc };
}

const digits = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");

export function issue(req: IssueCardRequest) {
  if (!can("cards.issue")) throw new MockError(403, "forbidden");
  const holder = bank().members.find((m) => m.id === req.holderId && m.status === "active");
  if (!holder || !holding(req.holdingId)) throw new MockError(422, "not_found");
  const monthly = new Decimal(req.monthlyLimit || 0);
  const perPayment = new Decimal(req.perPaymentLimit || 0);
  if (monthly.lte(0) || perPayment.lte(0) || perPayment.gt(monthly)) throw new MockError(422, "invalid_amount");

  const number = `4539${digits(12)}`;
  const now = new Date();
  const expiry = `${String(now.getMonth() + 1).padStart(2, "0")}/${String((now.getFullYear() + 4) % 100).padStart(2, "0")}`;
  const name = req.label?.trim();
  const card: CardRow = {
    id: newId("c"),
    label: name ? T(name, name) : req.type === "virtual" ? T("Virtual card", "虚拟卡") : T("Physical card", "实体卡"),
    holderId: holder.id, type: req.type, last4: number.slice(-4), expiry, status: "active", spent: "0",
    monthlyLimit: monthly.toString(), perPaymentLimit: perPayment.toString(), holdingId: req.holdingId,
    controls: controls(true, true, false), number, cvc: digits(3), createdAt: now.toISOString(),
    delivery: req.type === "physical" ? { address: T(req.address ?? "", req.address ?? ""), arrivesBy: inDays(7) } : undefined,
  };
  state().cards.push(card);
  cardsStore.save();
  return card;
}
