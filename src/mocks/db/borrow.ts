/**
 * Borrow: loans against crypto held in the business's wallets.
 * Collateral leaves the wallet while it is pledged and returns when the loan is repaid.
 */
import Decimal from "decimal.js";
import type { AttentionItem } from "@/lib/api/types";
import { addTransaction, adjust, available, can, holding, holdings, memberName, MockError, notify, RATES, roundTo, session, setContribution, setLoanAttention, setPledgedValue } from "./core";
import { ago, createStore, localise, newId, T, type Lang, type Text } from "./store";

const REPORTING = "USD";
const money = (amount: Decimal.Value, asset: string) => ({ amount: new Decimal(amount).toString(), asset });
const price = (asset: string) => new Decimal(RATES[asset] ?? 1);

export type Health = "healthy" | "caution" | "at_risk";

/** Per collateral asset: how far you can borrow, and where the warnings and liquidation sit. */
export const TERMS: Record<string, { maxLtv: number; cautionLtv: number; atRiskLtv: number; liquidationLtv: number; apr: string; provider: string }> = {
  ETH: { maxLtv: 0.6, cautionLtv: 0.65, atRiskLtv: 0.75, liquidationLtv: 0.85, apr: "0.0790", provider: "Meridian Credit" },
  APT: { maxLtv: 0.45, cautionLtv: 0.5, atRiskLtv: 0.6, liquidationLtv: 0.7, apr: "0.0950", provider: "Meridian Credit" },
};

/** What a loan can be paid out in and repaid from: dollars or USDC, one for one. */
const DOLLARS = ["USD", "USDC"];

interface LoanEvent {
  id: string;
  kind: "opened" | "collateral_added" | "repayment" | "interest" | "closed";
  amount?: { amount: string; asset: string };
  at: string;
  by?: Text;
}

interface LoanRow {
  id: string;
  collateralAsset: string;
  collateralAmount: string;
  /** The wallet holding the collateral came from and returns to. */
  collateralHoldingId: string;
  currency: string;
  principal: string;
  interest: string;
  apr: string;
  status: "active" | "repaid";
  openedAt: string;
  closedAt?: string;
  events: LoanEvent[];
}

const seed = (): { loans: LoanRow[] } => ({
  loans: [
    {
      id: "l1", collateralAsset: "ETH", collateralAmount: "51.47", collateralHoldingId: "w_eth:ETH", currency: "USD",
      principal: "98600", interest: "1400", apr: TERMS.ETH.apr, status: "active", openedAt: ago(74),
      events: [
        { id: "e1", kind: "opened", amount: money("110000", "USD"), at: ago(74, 10, 5), by: T("Mei Ling Tan", "Mei Ling Tan") },
        { id: "e2", kind: "interest", amount: money("1400", "USD"), at: ago(3, 0, 0) },
        { id: "e3", kind: "repayment", amount: money("11400", "USD"), at: ago(32, 15, 20), by: T("Mei Ling Tan", "Mei Ling Tan") },
      ],
    },
    {
      id: "l2", collateralAsset: "APT", collateralAmount: "6945", collateralHoldingId: "w_apt:APT", currency: "USDC",
      principal: "19700", interest: "300", apr: TERMS.APT.apr, status: "active", openedAt: ago(41),
      events: [
        { id: "e4", kind: "opened", amount: money("19700", "USDC"), at: ago(41, 11, 40), by: T("Daniel Wong", "Daniel Wong") },
        { id: "e5", kind: "interest", amount: money("300", "USDC"), at: ago(3, 0, 0) },
      ],
    },
  ],
});

export const borrowStore = createStore("borrow", seed);
const state = () => borrowStore.get();
const loans = () => (session().empty ? [] : state().loans);

const outstanding = (l: LoanRow) => new Decimal(l.principal).plus(l.interest);
const collateralValue = (asset: string, amount: Decimal.Value) => new Decimal(amount).mul(price(asset));
const ltvOf = (l: LoanRow) => {
  const value = collateralValue(l.collateralAsset, l.collateralAmount);
  return value.isZero() ? 0 : outstanding(l).div(value).toNumber();
};

export function healthOf(asset: string, ltv: number): Health {
  const t = TERMS[asset];
  if (ltv >= t.atRiskLtv) return "at_risk";
  if (ltv >= t.cautionLtv) return "caution";
  return "healthy";
}

function sync() {
  const total = loans().filter((l) => l.status === "active").reduce((acc, l) => acc.plus(outstanding(l)), new Decimal(0));
  setContribution("borrowed", total.neg());
}

// Home's "Needs attention" reads live loan health from here.
setLoanAttention(() =>
  loans()
    .filter((l) => l.status === "active" && healthOf(l.collateralAsset, ltvOf(l)) !== "healthy")
    .map((l): AttentionItem => ({ id: `a_${l.id}`, type: "loan_health", loanId: l.id, asset: l.collateralAsset, ltv: Math.round(ltvOf(l) * 100) / 100, liquidationLtv: TERMS[l.collateralAsset].liquidationLtv })),
);

// Pledged collateral still counts towards Crypto on Home.
setPledgedValue(() =>
  loans()
    .filter((l) => l.status === "active")
    .reduce((acc, l) => acc.plus(collateralValue(l.collateralAsset, l.collateralAmount)), new Decimal(0))
    .toFixed(2),
);

/* ---------------------------------------------------------------- views */

function viewLoan(l: LoanRow, lang: Lang) {
  const t = TERMS[l.collateralAsset];
  const ltv = ltvOf(l);
  const owed = outstanding(l);
  const amount = new Decimal(l.collateralAmount);
  return localise(
    {
      id: l.id, status: l.status, provider: t.provider,
      collateral: {
        asset: l.collateralAsset, amount: money(amount, l.collateralAsset),
        value: money(collateralValue(l.collateralAsset, amount).toFixed(2), REPORTING), price: money(price(l.collateralAsset).toFixed(2), REPORTING),
        holdingId: l.collateralHoldingId,
      },
      currency: l.currency,
      principal: money(l.principal, l.currency),
      interest: money(l.interest, l.currency),
      outstanding: money(owed, l.currency),
      apr: l.apr,
      ltv, health: healthOf(l.collateralAsset, ltv),
      maxLtv: t.maxLtv, cautionLtv: t.cautionLtv, atRiskLtv: t.atRiskLtv, liquidationLtv: t.liquidationLtv,
      /** The collateral price at which the loan would be liquidated. */
      liquidationPrice: money(amount.isZero() ? 0 : owed.div(amount.mul(t.liquidationLtv)).toFixed(2), REPORTING),
      openedAt: l.openedAt, closedAt: l.closedAt,
      events: [...l.events].sort((a, b) => b.at.localeCompare(a.at)),
    },
    lang,
  );
}

const dollarSources = (lang: Lang) => holdings().filter((h) => DOLLARS.includes(h.asset)).map((h) => localise(h, lang));

export function collateralOptions(lang: Lang) {
  return Object.entries(TERMS).flatMap(([asset, t]) =>
    holdings()
      .filter((h) => h.asset === asset)
      .map((h) => ({
        holding: localise(h, lang), asset, price: money(price(asset).toFixed(2), REPORTING), apr: t.apr, provider: t.provider,
        maxLtv: t.maxLtv, cautionLtv: t.cautionLtv, atRiskLtv: t.atRiskLtv, liquidationLtv: t.liquidationLtv,
        maxBorrow: money(collateralValue(asset, h.balance.amount).mul(t.maxLtv).toDecimalPlaces(2, Decimal.ROUND_DOWN), REPORTING),
      })),
  );
}

export function listLoans(lang: Lang) {
  sync();
  const active = loans().filter((l) => l.status === "active");
  const options = collateralOptions(lang);
  return {
    items: loans().map((l) => viewLoan(l, lang)),
    outstanding: money(active.reduce((acc, l) => acc.plus(outstanding(l)), new Decimal(0)).toFixed(2), REPORTING),
    pledged: money(active.reduce((acc, l) => acc.plus(collateralValue(l.collateralAsset, l.collateralAmount)), new Decimal(0)).toFixed(2), REPORTING),
    availableToBorrow: money(options.reduce((acc, o) => acc.plus(o.maxBorrow.amount), new Decimal(0)).toFixed(2), REPORTING),
    collateral: options,
    payoutTo: dollarSources(lang),
  };
}

export function getLoan(id: string, lang: Lang) {
  sync();
  const l = loans().find((x) => x.id === id);
  if (!l) throw new MockError(404, "not_found");
  return {
    ...viewLoan(l, lang),
    repayFrom: dollarSources(lang),
    topUpFrom: holdings().filter((h) => h.asset === l.collateralAsset).map((h) => localise(h, lang)),
  };
}

/* ---------------------------------------------------------------- actions */

/** Members' names read the same in both languages. */
const by = (): Text => {
  const n = memberName(session().userId);
  return T(n, n);
};

export function openLoan(body: { collateralHoldingId: string; collateralAmount: string; amount: string; toHoldingId: string }) {
  if (!can("borrow.manage")) throw new MockError(403, "forbidden");
  const from = holding(body.collateralHoldingId);
  const to = holding(body.toHoldingId);
  if (!from || !to || !TERMS[from.asset] || !DOLLARS.includes(to.asset)) throw new MockError(404, "not_found");
  const t = TERMS[from.asset];
  const pledge = roundTo(body.collateralAmount, from.asset);
  const amount = new Decimal(body.amount).toDecimalPlaces(2, Decimal.ROUND_DOWN);
  if (pledge.lte(0) || amount.lte(0)) throw new MockError(422, "invalid_amount");
  if (pledge.gt(available(from.id))) throw new MockError(422, "insufficient_funds");
  if (amount.div(collateralValue(from.asset, pledge)).toNumber() > t.maxLtv + 1e-9) throw new MockError(422, "invalid_amount");

  adjust(from.id, pledge.neg());
  adjust(to.id, amount);
  const now = new Date().toISOString();
  const loan: LoanRow = {
    id: newId("l"), collateralAsset: from.asset, collateralAmount: pledge.toString(), collateralHoldingId: from.id, currency: to.asset,
    principal: amount.toString(), interest: "0", apr: t.apr, status: "active", openedAt: now,
    events: [{ id: newId("e"), kind: "opened", amount: money(amount, to.asset), at: now, by: by() }],
  };
  state().loans.unshift(loan);
  borrowStore.save();
  addTransaction({ kind: "loan", status: "completed", amount: money(amount, to.asset), counterparty: t.provider, note: T(`${from.asset}-backed loan`, `${from.asset} 抵押贷款`), holdingId: to.id });
  sync();
  return { loanId: loan.id };
}

export function repay(id: string, body: { fromHoldingId: string; amount: string }) {
  if (!can("borrow.manage")) throw new MockError(403, "forbidden");
  const l = state().loans.find((x) => x.id === id && x.status === "active");
  const from = holding(body.fromHoldingId);
  if (!l || !from || !DOLLARS.includes(from.asset)) throw new MockError(404, "not_found");
  const owed = outstanding(l);
  const amount = Decimal.min(new Decimal(body.amount).toDecimalPlaces(2, Decimal.ROUND_DOWN), owed);
  if (amount.lte(0)) throw new MockError(422, "invalid_amount");
  if (amount.gt(available(from.id))) throw new MockError(422, "insufficient_funds");

  adjust(from.id, amount.neg());
  // Interest is paid off first, then the principal.
  const toInterest = Decimal.min(amount, l.interest);
  l.interest = new Decimal(l.interest).minus(toInterest).toString();
  l.principal = new Decimal(l.principal).minus(amount.minus(toInterest)).toString();
  const now = new Date().toISOString();
  l.events.push({ id: newId("e"), kind: "repayment", amount: money(amount, l.currency), at: now, by: by() });
  const closed = outstanding(l).isZero();
  if (closed) {
    adjust(l.collateralHoldingId, l.collateralAmount);
    l.events.push({ id: newId("e"), kind: "closed", amount: money(l.collateralAmount, l.collateralAsset), at: now });
    l.collateralAmount = "0";
    l.status = "repaid";
    l.closedAt = now;
  }
  borrowStore.save();
  addTransaction({ kind: "repayment", status: "completed", amount: money(amount.neg(), from.asset), counterparty: TERMS[l.collateralAsset].provider, note: T(`${l.collateralAsset}-backed loan`, `${l.collateralAsset} 抵押贷款`), holdingId: from.id });
  sync();
  return { closed };
}

export function addCollateral(id: string, body: { fromHoldingId: string; amount: string }) {
  if (!can("borrow.manage")) throw new MockError(403, "forbidden");
  const l = state().loans.find((x) => x.id === id && x.status === "active");
  const from = holding(body.fromHoldingId);
  if (!l || !from || from.asset !== l.collateralAsset) throw new MockError(404, "not_found");
  const amount = roundTo(body.amount, from.asset);
  if (amount.lte(0)) throw new MockError(422, "invalid_amount");
  if (amount.gt(available(from.id))) throw new MockError(422, "insufficient_funds");

  const before = healthOf(l.collateralAsset, ltvOf(l));
  adjust(from.id, amount.neg());
  l.collateralAmount = new Decimal(l.collateralAmount).plus(amount).toString();
  l.events.push({ id: newId("e"), kind: "collateral_added", amount: money(amount, l.collateralAsset), at: new Date().toISOString(), by: by() });
  borrowStore.save();
  const after = healthOf(l.collateralAsset, ltvOf(l));
  if (before !== "healthy" && after === "healthy") {
    notify({ type: "loan_health", title: T("Loan is healthy again", "贷款已恢复健康"), body: T(`Your ${l.collateralAsset}-backed loan is back below ${TERMS[l.collateralAsset].cautionLtv * 100}% loan-to-value.`, `您的 ${l.collateralAsset} 抵押贷款的贷款价值比已回到 ${TERMS[l.collateralAsset].cautionLtv * 100}% 以下。`), href: `/borrow/${l.id}` });
  }
  return { ltv: ltvOf(l) };
}

