/**
 * Earn: yield products and the business's positions in them.
 * Money moves through the core helpers so balances, activity and the Home split stay in step.
 */
import Decimal from "decimal.js";
import { addTransaction, adjust, available, can, holding, holdings, MockError, roundTo, session, setContribution, toUsd } from "./core";
import { ago, createStore, inDays, localise, newId, T, type Lang, type Text } from "./store";

const REPORTING = "USD";
const money = (amount: Decimal.Value, asset: string) => ({ amount: new Decimal(amount).toString(), asset });

export type RateType = "variable" | "fixed";
export type Risk = "low" | "medium" | "high";
export type Payout = "daily" | "monthly" | "maturity";

interface ProductRow {
  id: string;
  name: Text;
  provider: string;
  asset: string;
  kind: "cash" | "crypto";
  rate: string;
  rateType: RateType;
  /** Days locked; 0 for flexible products. */
  termDays: number;
  /** Days from asking to redeem until the money is back; 0 for same day. */
  noticeDays: number;
  risk: Risk;
  payout: Payout;
  minimum: string;
  fee: Text;
  how: Text;
  withdrawal: Text;
  riskNote: Text;
}

interface PositionRow {
  id: string;
  productId: string;
  principal: string;
  earned: string;
  openedAt: string;
  maturesAt?: string;
}

interface RedemptionRow {
  id: string;
  positionId: string;
  productId: string;
  amount: string;
  toHoldingId: string;
  availableAt: string;
  transactionId: string;
}

interface EarnState {
  positions: PositionRow[];
  redemptions: RedemptionRow[];
}

export const PRODUCTS: ProductRow[] = [
  {
    id: "p_treasury", name: T("US Treasury fund", "美国国债基金"), provider: "Northgate Asset Management", asset: "USD", kind: "cash",
    rate: "0.0432", rateType: "variable", termDays: 0, noticeDays: 1, risk: "low", payout: "monthly", minimum: "1000",
    fee: T("0.15% a year, taken from the yield", "每年 0.15%，从收益中扣除"),
    how: T(
      "Your money is invested in a money market fund that holds short-dated US government debt. The yield follows the interest rate the US central bank sets, so it moves when that rate changes.",
      "您的资金投资于一只持有短期美国国债的货币市场基金。收益跟随美国央行设定的利率变动，利率调整时收益也会随之变化。",
    ),
    withdrawal: T("Redeem any time. The money is back in your account the next working day.", "可随时赎回，资金将于下一个工作日回到您的账户。"),
    riskNote: T(
      "The fund aims to keep a stable value but is not a bank deposit and is not covered by deposit insurance. Past yields don't promise future ones.",
      "该基金力求保持价值稳定，但并非银行存款，不受存款保险保障。过往收益不代表未来收益。",
    ),
  },
  {
    id: "p_usdc_flex", name: T("USDC flexible", "USDC 活期"), provider: "Meridian Credit", asset: "USDC", kind: "crypto",
    rate: "0.0480", rateType: "variable", termDays: 0, noticeDays: 0, risk: "medium", payout: "daily", minimum: "100",
    fee: T("No fee. The rate shown is after the provider's margin.", "无手续费。所示利率已扣除服务商的利差。"),
    how: T(
      "Your USDC is lent to vetted institutional borrowers who post collateral worth more than they borrow. The rate changes with demand to borrow.",
      "您的 USDC 将出借给经过审核的机构借款人，借款人需提供价值高于借款额的抵押品。利率随借款需求变化。",
    ),
    withdrawal: T("Redeem any time. It's back in your wallet within minutes.", "可随时赎回，几分钟内即回到您的钱包。"),
    riskNote: T(
      "If a borrower fails and their collateral doesn't cover the loan, you could lose some of what you deposited. This is not a bank deposit.",
      "如果借款人违约且其抵押品不足以覆盖借款，您可能损失部分存入资金。这不是银行存款。",
    ),
  },
  {
    id: "p_usdc_fixed", name: T("USDC 90-day fixed", "USDC 90 天定期"), provider: "Meridian Credit", asset: "USDC", kind: "crypto",
    rate: "0.0620", rateType: "fixed", termDays: 90, noticeDays: 0, risk: "medium", payout: "maturity", minimum: "10000",
    fee: T("No fee. The rate shown is after the provider's margin.", "无手续费。所示利率已扣除服务商的利差。"),
    how: T(
      "Your USDC is lent for a fixed 90 days to vetted institutional borrowers who post collateral. The rate is set when you deposit and doesn't change.",
      "您的 USDC 将以 90 天固定期限出借给提供抵押品的经审核机构借款人。利率在存入时确定，期间不变。",
    ),
    withdrawal: T("Locked for 90 days. At maturity the deposit and the interest return to your wallet.", "锁定 90 天。到期后本金和利息将回到您的钱包。"),
    riskNote: T(
      "You can't take the money out early. If a borrower fails and their collateral doesn't cover the loan, you could lose some of it.",
      "到期前无法提前取出。如果借款人违约且抵押品不足以覆盖借款，您可能损失部分资金。",
    ),
  },
  {
    id: "p_hkd_term", name: T("HKD 3-month time deposit", "港元 3 个月定期存款"), provider: "Harbour Bank (Hong Kong)", asset: "HKD", kind: "cash",
    rate: "0.0365", rateType: "fixed", termDays: 91, noticeDays: 0, risk: "low", payout: "maturity", minimum: "50000",
    fee: T("No fee.", "无手续费。"),
    how: T(
      "A time deposit with a licensed Hong Kong bank. The bank pays a fixed rate for keeping the money for three months.",
      "存放于香港持牌银行的定期存款。银行为三个月的存期支付固定利率。",
    ),
    withdrawal: T("Locked for 3 months. At maturity the deposit and the interest return to your HKD account.", "锁定 3 个月。到期后本金和利息将回到您的港元账户。"),
    riskNote: T(
      "Covered by the Hong Kong Deposit Protection Scheme up to HK$800,000 per bank. Amounts above that are not protected.",
      "受香港存款保障计划保障，每家银行上限为 HK$800,000，超出部分不受保障。",
    ),
  },
  {
    id: "p_eth_stake", name: T("ETH staking", "ETH 质押"), provider: "Lattice Staking", asset: "ETH", kind: "crypto",
    rate: "0.0310", rateType: "variable", termDays: 0, noticeDays: 3, risk: "medium", payout: "daily", minimum: "0.1",
    fee: T("10% of the rewards", "收益的 10%"),
    how: T(
      "Your ETH helps secure the Ethereum network through a professional validator. The network pays rewards for this, which change with how much ETH is staked overall.",
      "您的 ETH 通过专业验证节点参与维护以太坊网络安全。网络为此支付奖励，奖励随全网质押总量变化。",
    ),
    withdrawal: T("Unstaking takes about 3 days. Rewards stop while it unstakes.", "解除质押约需 3 天，期间不再产生收益。"),
    riskNote: T(
      "Rewards are paid in ETH, so their value moves with the price. If the validator breaks network rules, part of the stake can be cut (slashing).",
      "收益以 ETH 支付，其价值随价格波动。如果验证节点违反网络规则，部分质押资产可能被罚没。",
    ),
  },
  {
    id: "p_apt_stake", name: T("APT staking", "APT 质押"), provider: "Lattice Staking", asset: "APT", kind: "crypto",
    rate: "0.0680", rateType: "variable", termDays: 0, noticeDays: 14, risk: "high", payout: "daily", minimum: "11",
    fee: T("10% of the rewards", "收益的 10%"),
    how: T(
      "Your APT is delegated to a validator that helps run the Aptos network. The network pays rewards for this, set by the network and changing over time.",
      "您的 APT 委托给参与运行 Aptos 网络的验证节点。网络为此支付奖励，奖励由网络设定并随时间变化。",
    ),
    withdrawal: T("Unstaking takes up to 14 days, at the end of the network's lock-up period.", "解除质押最长需 14 天，于网络锁定期结束时完成。"),
    riskNote: T(
      "APT's price can move sharply, and rewards are paid in APT. The rate is set by the network and can fall.",
      "APT 价格可能大幅波动，收益以 APT 支付。利率由网络设定，可能下降。",
    ),
  },
];

const seed = (): EarnState => ({
  positions: [
    { id: "pos_treasury", productId: "p_treasury", principal: "100000", earned: "1350", openedAt: ago(124) },
    { id: "pos_usdc_fixed", productId: "p_usdc_fixed", principal: "60000", earned: "900", openedAt: ago(60), maturesAt: inDays(30) },
    { id: "pos_apt", productId: "p_apt_stake", principal: "880", earned: "20", openedAt: ago(96) },
  ],
  redemptions: [],
});

export const earnStore = createStore("earn", seed);
const state = () => earnStore.get();

const product = (id: string) => PRODUCTS.find((p) => p.id === id);
const valueOf = (p: PositionRow) => new Decimal(p.principal).plus(p.earned);

/** Pays out redemptions whose notice has passed, then reports the invested total to Home. */
export function settle() {
  const s = state();
  const now = Date.now();
  const due = s.redemptions.filter((r) => Date.parse(r.availableAt) <= now);
  for (const r of due) {
    adjust(r.toHoldingId, r.amount);
  }
  if (due.length) {
    s.redemptions = s.redemptions.filter((r) => !due.includes(r));
    earnStore.save();
  }
  syncContribution();
}

function syncContribution() {
  const s = state();
  const usd = (amount: Decimal.Value, asset: string) => toUsd(money(amount, asset));
  const positions = s.positions.reduce((acc, p) => acc.plus(usd(valueOf(p), product(p.productId)!.asset)), new Decimal(0));
  const pending = s.redemptions.reduce((acc, r) => acc.plus(usd(r.amount, product(r.productId)!.asset)), new Decimal(0));
  setContribution("invested", positions.plus(pending));
}

/** Holdings that can fund a product: same asset. */
const sourcesFor = (asset: string) => holdings().filter((h) => h.asset === asset);

/* ---------------------------------------------------------------- views */

function nextPayout(p: ProductRow, pos: PositionRow) {
  if (p.payout === "maturity") return pos.maturesAt;
  const d = new Date();
  if (p.payout === "daily") {
    d.setDate(d.getDate() + 1);
    d.setHours(0, 0, 0, 0);
  } else {
    d.setMonth(d.getMonth() + 1, 1);
    d.setHours(9, 0, 0, 0);
  }
  return d.toISOString();
}

/** Twelve monthly points that wander around today's rate; a fixed product stays flat. */
function rateHistory(p: ProductRow) {
  const base = Number(p.rate);
  let seedN = p.id.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const rand = () => {
    seedN = (seedN * 9301 + 49297) % 233280;
    return seedN / 233280;
  };
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (11 - i), 1);
    const drift = p.rateType === "fixed" ? 0 : (rand() - 0.5) * base * 0.25 + (11 - i) * base * 0.012;
    return { at: d.toISOString(), rate: (i === 11 ? base : Math.max(0.001, base + drift)).toFixed(4) };
  });
}

function viewProduct(p: ProductRow, lang: Lang) {
  return localise(
    {
      id: p.id, name: p.name, provider: p.provider, asset: p.asset, kind: p.kind, rate: p.rate, rateType: p.rateType,
      termDays: p.termDays, noticeDays: p.noticeDays, risk: p.risk, payout: p.payout, minimum: money(p.minimum, p.asset),
      fee: p.fee, how: p.how, withdrawal: p.withdrawal, riskNote: p.riskNote,
    },
    lang,
  );
}

function viewPosition(pos: PositionRow, lang: Lang) {
  const p = product(pos.productId)!;
  const value = valueOf(pos);
  const locked = Boolean(pos.maturesAt && Date.parse(pos.maturesAt) > Date.now());
  const redeeming = state().redemptions.filter((r) => r.positionId === pos.id);
  return {
    id: pos.id,
    product: viewProduct(p, lang),
    principal: money(pos.principal, p.asset),
    earned: money(pos.earned, p.asset),
    value: money(value, p.asset),
    valueReporting: money(toUsd(money(value, p.asset)).toFixed(2), REPORTING),
    openedAt: pos.openedAt,
    maturesAt: pos.maturesAt,
    nextPayout: nextPayout(p, pos),
    redeemable: !locked,
    redeeming: redeeming.map((r) => ({ amount: money(r.amount, p.asset), availableAt: r.availableAt })),
    sources: sourcesFor(p.asset).map((h) => localise(h, lang)),
  };
}

const positionsList = () => (session().empty ? [] : state().positions);

export function listProducts(lang: Lang) {
  return { items: PRODUCTS.map((p) => ({ ...viewProduct(p, lang), held: positionsList().some((pos) => pos.productId === p.id) })) };
}

export function getProduct(id: string, lang: Lang) {
  const p = product(id);
  if (!p) throw new MockError(404, "not_found");
  const pos = positionsList().find((x) => x.productId === id);
  return {
    ...viewProduct(p, lang),
    rateHistory: rateHistory(p),
    position: pos ? viewPosition(pos, lang) : null,
    sources: sourcesFor(p.asset).map((h) => localise(h, lang)),
  };
}

export function listPositions(lang: Lang) {
  const items = positionsList().map((pos) => viewPosition(pos, lang));
  const sum = (key: "value" | "earned") =>
    positionsList().reduce((acc, pos) => {
      const asset = product(pos.productId)!.asset;
      return acc.plus(toUsd(money(key === "value" ? valueOf(pos) : pos.earned, asset)));
    }, new Decimal(0));
  const pending = session().empty ? [] : state().redemptions;
  const pendingUsd = pending.reduce((acc, r) => acc.plus(toUsd(money(r.amount, product(r.productId)!.asset))), new Decimal(0));
  return {
    items,
    total: money(sum("value").plus(pendingUsd).toFixed(2), REPORTING),
    earned: money(sum("earned").toFixed(2), REPORTING),
  };
}

/* ---------------------------------------------------------------- actions */

export function deposit(body: { productId: string; fromHoldingId: string; amount: string }) {
  if (!can("earn.manage")) throw new MockError(403, "forbidden");
  const p = product(body.productId);
  const from = holding(body.fromHoldingId);
  if (!p || !from) throw new MockError(404, "not_found");
  if (from.asset !== p.asset) throw new MockError(422, "invalid_amount");
  const amount = roundTo(body.amount, p.asset);
  if (amount.lte(0) || amount.lt(p.minimum)) throw new MockError(422, "invalid_amount");
  if (amount.gt(available(from.id))) throw new MockError(422, "insufficient_funds");

  adjust(from.id, amount.neg());
  const s = state();
  // Flexible products top up the existing position; fixed ones open a new term each time.
  const existing = p.termDays === 0 ? s.positions.find((x) => x.productId === p.id) : undefined;
  let position: PositionRow;
  if (existing) {
    existing.principal = new Decimal(existing.principal).plus(amount).toString();
    position = existing;
  } else {
    position = { id: newId("pos"), productId: p.id, principal: amount.toString(), earned: "0", openedAt: new Date().toISOString(), maturesAt: p.termDays ? inDays(p.termDays) : undefined };
    s.positions.unshift(position);
  }
  earnStore.save();
  const tx = addTransaction({ kind: "deposit", status: "completed", amount: money(amount.neg(), p.asset), counterparty: p.provider, note: p.name, holdingId: from.id });
  syncContribution();
  return { positionId: position.id, transactionId: tx.id, maturesAt: position.maturesAt };
}

export function redeem(body: { positionId: string; toHoldingId: string; amount: string }) {
  if (!can("earn.manage")) throw new MockError(403, "forbidden");
  const s = state();
  const pos = s.positions.find((x) => x.id === body.positionId);
  if (!pos) throw new MockError(404, "not_found");
  const p = product(pos.productId)!;
  const to = holding(body.toHoldingId);
  if (!to || to.asset !== p.asset) throw new MockError(404, "not_found");
  if (pos.maturesAt && Date.parse(pos.maturesAt) > Date.now()) throw new MockError(422, "locked");
  const amount = roundTo(body.amount, p.asset);
  const value = valueOf(pos);
  if (amount.lte(0) || amount.gt(value)) throw new MockError(422, "invalid_amount");

  // Take it from the earnings first, then the deposit.
  const fromEarned = Decimal.min(amount, pos.earned);
  pos.earned = new Decimal(pos.earned).minus(fromEarned).toString();
  pos.principal = new Decimal(pos.principal).minus(amount.minus(fromEarned)).toString();
  if (valueOf(pos).isZero()) s.positions = s.positions.filter((x) => x !== pos);

  const availableAt = p.noticeDays ? inDays(p.noticeDays) : new Date().toISOString();
  const tx = addTransaction({
    kind: "yield", status: p.noticeDays ? "processing" : "completed", amount: money(amount, p.asset), counterparty: p.provider, note: p.name,
    holdingId: to.id, completesAt: p.noticeDays ? availableAt : undefined,
    arrival: p.noticeDays ? T(`In about ${p.noticeDays} day${p.noticeDays === 1 ? "" : "s"}`, `约 ${p.noticeDays} 天后`) : undefined,
  });
  if (p.noticeDays) s.redemptions.push({ id: newId("red"), positionId: pos.id, productId: p.id, amount: amount.toString(), toHoldingId: to.id, availableAt, transactionId: tx.id });
  else adjust(to.id, amount);
  earnStore.save();
  syncContribution();
  return { transactionId: tx.id, availableAt, closed: !s.positions.includes(pos) };
}
