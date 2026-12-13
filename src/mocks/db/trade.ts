/**
 * The mock trading venue. Prices follow a smooth, repeatable path over time, so every
 * reload agrees with the last one; markets with trading hours freeze outside them.
 * Orders settle against the operating US dollar account.
 */
import Decimal from "decimal.js";
import type {
  Book, Candle, CandleRange, Market, MarketCategory, MarketDetail, Order, PerpPosition, PlaceOrder, Portfolio, Position,
} from "@/features/trade/types";
import { money } from "@/lib/money";
import { addTransaction, adjust, available, can, currentMember, MockError, notify, session } from "./core";
import { isOpen, lastOpen, nextOpen, nyClock, type Hours } from "./market-hours";
import { createStore, localise, newId, T, type Lang, type Text } from "./store";

const FUNDING = "usd";
const SPOT_FEE = 0.001;
const PERP_FEE = 0.0005;


interface MarketDef {
  symbol: string;
  name: Text;
  category: MarketCategory;
  venue: Text;
  base: number;
  /** Relative size of price moves. */
  vol: number;
  decimals: number;
  quantityDecimals: number;
  unit: Text;
  hours: Hours;
  about: Text;
  /** Average 24h volume in US dollars. */
  volume: number;
  maxLeverage?: number;
  yield?: number;
  underlying?: string;
}

const crypto = (symbol: string, en: string, zh: string, base: number, vol: number, decimals: number, volume: number, about: Text): MarketDef => ({
  symbol, name: T(en, zh), category: "crypto", venue: T("Spot · trades 24/7", "现货 · 全天候交易"), base, vol, decimals, quantityDecimals: 6,
  unit: T(symbol, symbol), hours: "always", about, volume,
});
const stock = (symbol: string, en: string, zh: string, base: number, vol: number, volume: number, about: Text): MarketDef => ({
  symbol, name: T(en, zh), category: "stocks", venue: T("Nasdaq · US equity", "纳斯达克 · 美股"), base, vol, decimals: 2, quantityDecimals: 4,
  unit: T("shares", "股"), hours: "stocks", about, volume,
});
const bond = (symbol: string, en: string, zh: string, base: number, yieldPct: number, volume: number): MarketDef => ({
  symbol, name: T(en, zh), category: "bonds", venue: T("US Treasury · price per 100 face value", "美国国债 · 每 100 面值价格"), base, vol: 0.08, decimals: 3,
  quantityDecimals: 0, unit: T("units", "份"), hours: "bonds", yield: yieldPct, volume,
  about: T(
    "A tokenised US Treasury note held with a regulated custodian. One unit is 100 dollars of face value. You receive the interest as the price rises towards maturity.",
    "由受监管托管机构持有的代币化美国国债。一份对应 100 美元面值。随着临近到期，价格逐步上升，您即获得相应利息。",
  ),
});
const commodity = (symbol: string, en: string, zh: string, base: number, vol: number, decimals: number, unit: Text, volume: number, about: Text): MarketDef => ({
  symbol, name: T(en, zh), category: "commodities", venue: T("Spot · trades 23 hours, Sun–Fri", "现货 · 周日至周五每日 23 小时"), base, vol, decimals,
  quantityDecimals: 2, unit, hours: "commodities", about, volume,
});
const perp = (symbol: string, underlying: string, en: string, zh: string, base: number, vol: number, decimals: number, maxLeverage: number, volume: number): MarketDef => ({
  symbol, name: T(en, zh), category: "perps", venue: T(`Perpetual · up to ${maxLeverage}×`, `永续合约 · 最高 ${maxLeverage} 倍`), base, vol, decimals, quantityDecimals: 4,
  unit: T(underlying, underlying), hours: "always", maxLeverage, underlying, volume,
  about: T(
    `A contract that follows the price of ${underlying} with no expiry. You post margin and can go long or short with leverage. Funding is paid between longs and shorts every 8 hours.`,
    `跟踪 ${underlying} 价格且无到期日的合约。您缴纳保证金，即可使用杠杆做多或做空。多空双方每 8 小时互付一次资金费。`,
  ),
});

export const MARKETS: MarketDef[] = [
  crypto("BTC", "Bitcoin", "比特币", 98420, 1.2, 2, 31_400_000_000, T("The first and largest cryptocurrency by value. Supply is capped at 21 million coins.", "首个也是市值最大的加密货币，总量上限为 2,100 万枚。")),
  crypto("ETH", "Ether", "以太币", 2857.21, 1.4, 2, 14_200_000_000, T("The currency of the Ethereum network, used to pay for transactions and smart contracts.", "以太坊网络的原生货币，用于支付交易与智能合约费用。")),
  crypto("SOL", "Solana", "Solana", 212.4, 1.8, 2, 3_900_000_000, T("The currency of the Solana network, built for fast, low-cost transactions.", "Solana 网络的原生货币，专为快速、低成本交易而设计。")),
  crypto("APT", "Aptos", "Aptos", 9, 2, 4, 410_000_000, T("The currency of the Aptos network, which Vectant uses for fast stablecoin payments.", "Aptos 网络的原生货币，Vectant 用其进行快速稳定币支付。")),
  stock("AAPL", "Apple", "苹果", 248.13, 0.7, 11_800_000_000, T("Designs and sells the iPhone, Mac and related services.", "设计并销售 iPhone、Mac 及相关服务。")),
  stock("NVDA", "NVIDIA", "英伟达", 182.6, 1.1, 38_200_000_000, T("Makes the chips that power most AI computing.", "生产驱动大部分人工智能计算的芯片。")),
  stock("MSFT", "Microsoft", "微软", 468.35, 0.6, 9_400_000_000, T("Makes Windows, Office and the Azure cloud.", "开发 Windows、Office 及 Azure 云服务。")),
  stock("TSLA", "Tesla", "特斯拉", 412.9, 1.5, 24_600_000_000, T("Makes electric cars, batteries and solar products.", "生产电动汽车、电池及太阳能产品。")),
  bond("UST2Y", "US Treasury 2-year", "美国 2 年期国债", 99.42, 0.0412, 1_200_000_000),
  bond("UST10Y", "US Treasury 10-year", "美国 10 年期国债", 96.85, 0.0438, 2_100_000_000),
  bond("UST30Y", "US Treasury 30-year", "美国 30 年期国债", 93.1, 0.0461, 640_000_000),
  commodity("XAU", "Gold", "黄金", 2710.4, 0.4, 2, T("oz", "盎司"), 18_400_000_000, T("Tokenised gold held in London vaults. One unit is one troy ounce.", "存放于伦敦金库的代币化黄金。一份为 1 金衡盎司。")),
  commodity("XAG", "Silver", "白银", 31.42, 0.7, 3, T("oz", "盎司"), 2_800_000_000, T("Tokenised silver held in London vaults. One unit is one troy ounce.", "存放于伦敦金库的代币化白银。一份为 1 金衡盎司。")),
  commodity("WTI", "Crude oil (WTI)", "原油（WTI）", 71.24, 0.9, 2, T("bbl", "桶"), 6_100_000_000, T("West Texas Intermediate crude, tracked through front-month futures. One unit is one barrel.", "通过近月期货跟踪的西德克萨斯中质原油。一份为 1 桶。")),
  commodity("HG", "Copper", "铜", 4.214, 0.6, 4, T("lb", "磅"), 900_000_000, T("High-grade copper, tracked through front-month futures. One unit is one pound.", "通过近月期货跟踪的高品级铜。一份为 1 磅。")),
  perp("BTC-PERP", "BTC", "Bitcoin perpetual", "比特币永续合约", 98420, 1.2, 1, 20, 52_000_000_000),
  perp("ETH-PERP", "ETH", "Ether perpetual", "以太币永续合约", 2857.21, 1.4, 2, 20, 21_000_000_000),
  perp("SOL-PERP", "SOL", "Solana perpetual", "Solana 永续合约", 212.4, 1.8, 3, 10, 4_300_000_000),
];

const def = (symbol: string) => {
  const m = MARKETS.find((x) => x.symbol === symbol);
  if (!m) throw new MockError(404, "not_found");
  return m;
};

/* ================================================================== prices */

const seedOf = (symbol: string) => [...symbol].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 1000;
const noise = (n: number, seed: number) => {
  const x = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};
const DAY = 86_400_000;

/** The spot price a perp tracks, with a small premium. */
function rawPrice(m: MarketDef, t: number): number {
  const s = seedOf(m.underlying ?? m.symbol);
  const v = m.vol;
  const wave =
    0.12 * v * Math.sin((2 * Math.PI * t) / (210 * DAY) + s) +
    0.035 * v * Math.sin((2 * Math.PI * t) / (9 * DAY) + s * 2) +
    0.012 * v * Math.sin((2 * Math.PI * t) / (0.31 * DAY) + s * 3) +
    0.004 * v * Math.sin((2 * Math.PI * t) / (47 * 60_000) + s * 5) +
    0.0012 * v * noise(Math.floor(t / 60_000), s);
  // Anchor the path so that today's level sits near the base price.
  const anchor = 0.12 * v * Math.sin((2 * Math.PI * Date.UTC(2026, 11, 13)) / (210 * DAY) + s);
  const premium = m.category === "perps" ? 1.0004 : 1;
  return m.base * (1 + wave - anchor) * premium;
}

const priceAt = (m: MarketDef, t: number) => rawPrice(m, lastOpen(m.hours, t));
const fixed = (n: number, places: number) => new Decimal(n).toDecimalPlaces(places).toFixed(places);
export const priceOf = (symbol: string, t = Date.now()) => {
  const m = def(symbol);
  return new Decimal(fixed(priceAt(m, t), m.decimals));
};

const RANGES: Record<CandleRange, { count: number; step: number }> = {
  "1D": { count: 96, step: 15 * 60_000 },
  "1W": { count: 168, step: 60 * 60_000 },
  "1M": { count: 120, step: 6 * 60 * 60_000 },
  "1Y": { count: 260, step: DAY },
};

/** Candles ending now. Markets with hours skip the time they were closed. */
export function candles(symbol: string, range: CandleRange): Candle[] {
  const m = def(symbol);
  const { count, step } = RANGES[range];
  const out: Candle[] = [];
  const latest = lastOpen(m.hours, Date.now());
  const current = rawPrice(m, latest);
  let end = Math.floor(latest / step) * step + step;
  for (let guard = 0; out.length < count && guard < count * 6; guard++) {
    const start = end - step;
    const include = m.hours === "always" || (step < DAY ? isOpen(m.hours, start + step / 2) : nyClock(start + 12 * 3_600_000).day % 6 !== 0);
    if (include) {
      const samples = [0, 0.25, 0.5, 0.75, 1].map((f) => rawPrice(m, start + f * step));
      const open = samples[0];
      const close = end > latest ? current : samples[4];
      const wick = Math.abs(noise(start / step, seedOf(m.symbol))) * 0.002 * m.vol;
      out.push({
        time: Math.floor(start / 1000),
        open: Number(fixed(open, m.decimals)),
        close: Number(fixed(close, m.decimals)),
        high: Number(fixed(Math.max(...samples, close) * (1 + wick), m.decimals)),
        low: Number(fixed(Math.min(...samples, close) * (1 - wick), m.decimals)),
        volume: Math.round((m.volume / (DAY / step)) * (0.6 + Math.abs(noise(start / step, seedOf(m.symbol) + 1)) * 1.6)),
      });
    }
    end = start;
  }
  return out.reverse();
}

function view(m: MarketDef, lang: Lang): Market {
  const now = Date.now();
  const open = isOpen(m.hours, now);
  const price = priceAt(m, now);
  const latest = lastOpen(m.hours, now);
  const before = rawPrice(m, latest - DAY);
  const spark = Array.from({ length: 24 }, (_, i) => Number(fixed(i === 23 ? price : rawPrice(m, latest - (23 - i) * 3_600_000), m.decimals)));
  // A bond's yield moves against its price.
  const bondYield = m.yield !== undefined ? m.yield - ((price - m.base) / m.base) * 0.12 : undefined;
  return localise(
    {
      symbol: m.symbol,
      name: m.name,
      category: m.category,
      venue: m.venue,
      price: fixed(price, m.decimals),
      change: new Decimal(price).div(before).minus(1).toFixed(6),
      decimals: m.decimals,
      quantityDecimals: m.quantityDecimals,
      unit: m.unit,
      open,
      nextOpenAt: open ? undefined : new Date(nextOpen(m.hours, now)).toISOString(),
      spark,
      maxLeverage: m.maxLeverage,
      fundingRate: m.category === "perps" ? (0.0001 + noise(Math.floor(now / (8 * 3_600_000)), seedOf(m.symbol)) * 0.0001).toFixed(6) : undefined,
      yield: bondYield?.toFixed(5),
      underlying: m.underlying,
    },
    lang,
  ) as Market;
}

const HOURS_TEXT: Record<Hours, Text> = {
  always: T("Trades 24 hours a day, every day.", "全年无休，24 小时交易。"),
  stocks: T("Monday to Friday, 9:30 to 16:00 New York time.", "周一至周五，纽约时间 9:30 至 16:00。"),
  bonds: T("Monday to Friday, 8:00 to 17:00 New York time.", "周一至周五，纽约时间 8:00 至 17:00。"),
  commodities: T("Sunday 18:00 to Friday 17:00 New York time, with a one-hour break at 17:00 each day.", "纽约时间周日 18:00 至周五 17:00，每日 17:00 休市一小时。"),
};

export const listMarkets = (lang: Lang, category?: string | null) =>
  MARKETS.filter((m) => !category || m.category === category).map((m) => view(m, lang));

export function marketDetail(symbol: string, lang: Lang): MarketDetail {
  const m = def(symbol);
  const day = candles(symbol, "1D");
  return {
    ...view(m, lang),
    about: m.about[lang],
    hours: HOURS_TEXT[m.hours][lang],
    high: fixed(Math.max(...day.map((c) => c.high)), m.decimals),
    low: fixed(Math.min(...day.map((c) => c.low)), m.decimals),
    volume: String(Math.round(m.volume * (0.8 + Math.abs(noise(Math.floor(Date.now() / DAY), seedOf(m.symbol))) * 0.5))),
  };
}

/** A believable order book and tape around the current price. */
export function book(symbol: string): Book {
  const m = def(symbol);
  const price = priceAt(m, Date.now());
  const tickSize = Math.max(10 ** -m.decimals, price * 0.0001);
  const s = seedOf(m.symbol);
  const n = Math.floor(Date.now() / 2000);
  const size = (i: number) => fixed((m.volume / price / 40000) * (0.3 + Math.abs(noise(n + i, s)) * 3), Math.min(4, m.quantityDecimals));
  const asks = Array.from({ length: 10 }, (_, i) => ({ price: fixed(price + tickSize * (i + 1), m.decimals), quantity: size(i) }));
  const bids = Array.from({ length: 10 }, (_, i) => ({ price: fixed(price - tickSize * (i + 1), m.decimals), quantity: size(i + 20) }));
  const trades = Array.from({ length: 14 }, (_, i) => {
    const at = Date.now() - i * (3000 + Math.abs(noise(n - i, s)) * 9000);
    return { price: fixed(priceAt(m, at), m.decimals), quantity: size(i + 40), side: noise(n - i, s + 3) > 0 ? ("buy" as const) : ("sell" as const), at: new Date(at).toISOString() };
  });
  return { bids, asks, trades };
}

/* ================================================================== book of record */

interface SpotRow { symbol: string; quantity: string; averagePrice: string }
interface PerpRow { id: string; symbol: string; side: "long" | "short"; quantity: string; entryPrice: string; leverage: number; margin: string }
interface OrderRow extends Omit<Order, "name" | "category" | "quantityDecimals" | "unit" | "decimals" | "notional" | "fee" | "createdBy"> {
  notional: string;
  fee: string;
  createdById: string;
}

interface TradeState {
  positions: SpotRow[];
  perps: PerpRow[];
  orders: OrderRow[];
  perpsAcknowledged: boolean;
}

const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000).toISOString();

function seed(): TradeState {
  const filled = (id: string, symbol: string, side: "buy" | "sell", quantity: string, price: string, mins: number, by = "m_tomas"): OrderRow => {
    const notional = new Decimal(quantity).mul(price);
    return { id, symbol, side, type: "market", quantity, filledPrice: price, notional: notional.toFixed(2), fee: notional.mul(SPOT_FEE).toFixed(2), status: "filled", createdAt: minutesAgo(mins), updatedAt: minutesAgo(mins), createdById: by };
  };
  return {
    positions: [
      { symbol: "BTC", quantity: "2.15", averagePrice: "71250" },
      { symbol: "SOL", quantity: "1800", averagePrice: "164.2" },
      { symbol: "NVDA", quantity: "620", averagePrice: "131.8" },
      { symbol: "AAPL", quantity: "400", averagePrice: "226.4" },
      { symbol: "UST10Y", quantity: "1500", averagePrice: "95.61" },
      { symbol: "XAU", quantity: "40", averagePrice: "2388" },
    ],
    perps: [{ id: "p1", symbol: "ETH-PERP", side: "long", quantity: "12", entryPrice: "2710.5", leverage: 3, margin: "10842.00" }],
    orders: [
      { id: "o1", symbol: "ETH", side: "buy", type: "limit", quantity: "8", limitPrice: "2600", notional: "20800.00", fee: "20.80", status: "open", createdAt: minutesAgo(60 * 26), updatedAt: minutesAgo(60 * 26), createdById: "m_tomas" },
      { id: "o2", symbol: "AAPL", side: "sell", type: "limit", quantity: "100", limitPrice: "275", notional: "27500.00", fee: "27.50", status: "open", createdAt: minutesAgo(60 * 50), updatedAt: minutesAgo(60 * 50), createdById: "m_tomas" },
      filled("o3", "NVDA", "buy", "120", "176.40", 60 * 30),
      filled("o4", "XAU", "buy", "10", "2652.10", 60 * 75),
      { id: "o5", symbol: "TSLA", side: "buy", type: "limit", quantity: "50", limitPrice: "360", notional: "18000.00", fee: "18.00", status: "cancelled", createdAt: minutesAgo(60 * 120), updatedAt: minutesAgo(60 * 98), createdById: "m_tomas" },
      filled("o6", "BTC", "sell", "0.25", "96110.00", 60 * 140),
    ],
    perpsAcknowledged: false,
  };
}

const store = createStore("trade", seed);
const state = () => store.get();

/* ================================================================== views */

const pnlRatio = (now: Decimal, basis: Decimal) => (basis.isZero() ? "0" : now.minus(basis).div(basis).toFixed(6));

function viewPosition(row: SpotRow, lang: Lang): Position {
  const m = def(row.symbol);
  const price = priceOf(row.symbol);
  const value = price.mul(row.quantity);
  const basis = new Decimal(row.averagePrice).mul(row.quantity);
  return {
    symbol: row.symbol, name: m.name[lang], category: m.category, quantity: row.quantity, unit: m.unit[lang], quantityDecimals: m.quantityDecimals,
    averagePrice: row.averagePrice, price: price.toFixed(m.decimals), decimals: m.decimals,
    value: money(value.toFixed(2), "USD"), pnl: money(value.minus(basis).toFixed(2), "USD"), pnlRatio: pnlRatio(value, basis),
  };
}

function perpPnl(row: PerpRow) {
  const price = priceOf(row.symbol);
  const diff = price.minus(row.entryPrice).mul(row.quantity);
  return row.side === "long" ? diff : diff.neg();
}

function viewPerp(row: PerpRow, lang: Lang): PerpPosition {
  const m = def(row.symbol);
  const pnl = perpPnl(row);
  const entry = new Decimal(row.entryPrice);
  const move = new Decimal(1).div(row.leverage).minus(0.005);
  const liquidation = row.side === "long" ? entry.mul(new Decimal(1).minus(move)) : entry.mul(new Decimal(1).plus(move));
  return {
    id: row.id, symbol: row.symbol, name: m.name[lang], side: row.side, quantity: row.quantity, quantityDecimals: m.quantityDecimals,
    entryPrice: row.entryPrice, price: priceOf(row.symbol).toFixed(m.decimals), decimals: m.decimals, leverage: row.leverage,
    margin: money(row.margin, "USD"), pnl: money(pnl.toFixed(2), "USD"), pnlRatio: pnl.div(row.margin).toFixed(6),
    liquidationPrice: liquidation.toFixed(m.decimals),
  };
}

function viewOrder(row: OrderRow, lang: Lang): Order {
  const m = def(row.symbol);
  const member = currentMember();
  return {
    ...row, name: m.name[lang], category: m.category, quantityDecimals: m.quantityDecimals, unit: m.unit[lang], decimals: m.decimals,
    notional: money(row.notional, "USD"), fee: money(row.fee, "USD"),
    createdBy: row.createdById === member.id ? member.name : row.createdById === "m_tomas" ? "Tomás Herrera" : "Mei Ling Chen",
  };
}

export function portfolio(lang: Lang): Portfolio {
  fillOrders();
  const s = state();
  const positions = s.positions.map((p) => viewPosition(p, lang));
  const perps = s.perps.map((p) => viewPerp(p, lang));
  const value = positions.reduce((a, p) => a.plus(p.value.amount), new Decimal(0)).plus(perps.reduce((a, p) => a.plus(p.margin.amount).plus(p.pnl.amount), new Decimal(0)));
  const yesterday = s.positions.reduce((a, p) => {
    const m = def(p.symbol);
    return a.plus(new Decimal(fixed(rawPrice(m, lastOpen(m.hours, Date.now()) - DAY), 6)).mul(p.quantity));
  }, new Decimal(0));
  const spotNow = positions.reduce((a, p) => a.plus(p.value.amount), new Decimal(0));
  const dayChange = spotNow.minus(yesterday);
  return {
    value: money(value.toFixed(2), "USD"),
    dayChange: money(dayChange.toFixed(2), "USD"),
    dayChangeRatio: yesterday.isZero() ? "0" : dayChange.div(yesterday).toFixed(6),
    buyingPower: money(available(FUNDING).toFixed(2), "USD"),
    fundingAccount: lang === "zh" ? "运营账户 · USD" : "Operating · USD",
    positions,
    perps,
    perpsAcknowledged: s.perpsAcknowledged,
  };
}

export function orders(lang: Lang, status: "open" | "history") {
  fillOrders();
  return state()
    .orders.filter((o) => (status === "open" ? o.status === "open" : o.status !== "open"))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((o) => viewOrder(o, lang));
}

/* ================================================================== trading */

function requirePlace() {
  if (!can("trade.place") || session().verification !== "approved") throw new MockError(403, "forbidden");
}

function record(m: MarketDef, text: Text, cash: Decimal) {
  addTransaction({ kind: "trade", status: "completed", amount: money(cash.toFixed(2), "USD"), counterparty: m.name.en, note: text, holdingId: FUNDING });
}

/** Moves cash and positions for a spot fill. */
function settleSpot(row: OrderRow, price: Decimal) {
  const s = state();
  const m = def(row.symbol);
  const notional = price.mul(row.quantity);
  const fee = notional.mul(SPOT_FEE);
  const position = s.positions.find((p) => p.symbol === row.symbol);
  if (row.side === "buy") {
    adjust(FUNDING, notional.plus(fee).neg());
    if (position) {
      const qty = new Decimal(position.quantity).plus(row.quantity);
      position.averagePrice = new Decimal(position.averagePrice).mul(position.quantity).plus(notional).div(qty).toFixed(m.decimals);
      position.quantity = qty.toString();
    } else {
      s.positions.push({ symbol: row.symbol, quantity: row.quantity, averagePrice: price.toFixed(m.decimals) });
    }
  } else {
    if (!position || new Decimal(position.quantity).lt(row.quantity)) throw new MockError(422, "insufficient_position");
    adjust(FUNDING, notional.minus(fee));
    const left = new Decimal(position.quantity).minus(row.quantity);
    if (left.isZero()) s.positions = s.positions.filter((p) => p !== position);
    else position.quantity = left.toString();
  }
  const verb = row.side === "buy" ? T(`Bought ${row.quantity} ${row.symbol}`, `买入 ${row.quantity} ${row.symbol}`) : T(`Sold ${row.quantity} ${row.symbol}`, `卖出 ${row.quantity} ${row.symbol}`);
  record(m, verb, row.side === "buy" ? notional.plus(fee).neg() : notional.minus(fee));
  Object.assign(row, { status: "filled", filledPrice: price.toFixed(m.decimals), notional: notional.toFixed(2), fee: fee.toFixed(2), updatedAt: new Date().toISOString(), waitsForOpen: undefined });
}

function openPerp(row: OrderRow, price: Decimal) {
  const s = state();
  const m = def(row.symbol);
  const leverage = row.leverage ?? 1;
  const notional = price.mul(row.quantity);
  const margin = notional.div(leverage);
  const fee = notional.mul(PERP_FEE);
  adjust(FUNDING, margin.plus(fee).neg());
  s.perps.push({ id: newId("p"), symbol: row.symbol, side: row.perpSide ?? "long", quantity: row.quantity, entryPrice: price.toFixed(m.decimals), leverage, margin: margin.toFixed(2) });
  const side = row.perpSide === "short" ? T("short", "做空") : T("long", "做多");
  record(m, T(`Opened ${row.quantity} ${row.symbol} ${side.en} at ${leverage}×`, `${side.zh} ${row.quantity} ${row.symbol}，${leverage} 倍杠杆`), margin.plus(fee).neg());
  Object.assign(row, { status: "filled", filledPrice: price.toFixed(m.decimals), notional: notional.toFixed(2), fee: fee.toFixed(2), updatedAt: new Date().toISOString() });
}

/** Fills limit orders whose price has been reached while the market was open. */
function fillOrders() {
  let changed = false;
  for (const row of state().orders) {
    if (row.status !== "open" || !row.limitPrice) continue;
    const m = def(row.symbol);
    if (!isOpen(m.hours, Date.now())) continue;
    const price = priceOf(row.symbol);
    const buying = row.side === "buy" || row.perpSide === "long";
    const reached = buying ? price.lte(row.limitPrice) : price.gte(row.limitPrice);
    if (!reached) continue;
    try {
      if (m.category === "perps") openPerp(row, new Decimal(row.limitPrice));
      else settleSpot(row, new Decimal(row.limitPrice));
      notify({ type: "payment_sent", title: T("Order filled", "订单已成交"), body: T(`Your limit order for ${row.quantity} ${row.symbol} filled at US$${row.limitPrice}.`, `您 ${row.quantity} ${row.symbol} 的限价单已按 US$${row.limitPrice} 成交。`), href: `/trade/${row.symbol}` });
    } catch {
      Object.assign(row, { status: "cancelled", updatedAt: new Date().toISOString() });
    }
    changed = true;
  }
  if (changed) store.save();
}

export function placeOrder(req: PlaceOrder, lang: Lang): Order {
  requirePlace();
  const s = state();
  const m = def(req.symbol);
  const quantity = new Decimal(req.quantity || 0);
  if (!quantity.isFinite() || quantity.lte(0) || quantity.decimalPlaces() > m.quantityDecimals) throw new MockError(422, "invalid_amount");
  const open = isOpen(m.hours, Date.now());
  if (req.type === "market" && !open) throw new MockError(422, "market_closed");
  const isPerp = m.category === "perps";
  if (isPerp && !s.perpsAcknowledged) throw new MockError(422, "risk_not_acknowledged");
  const leverage = isPerp ? Math.max(1, Math.min(m.maxLeverage ?? 1, Math.round(req.leverage ?? 1))) : undefined;
  const side = isPerp ? (req.perpSide === "short" ? "sell" : "buy") : (req.side ?? "buy");
  const price = req.type === "limit" ? new Decimal(req.limitPrice || 0) : priceOf(m.symbol);
  if (price.lte(0)) throw new MockError(422, "invalid_amount");
  const notional = price.mul(quantity);
  const cost = isPerp ? notional.div(leverage!).plus(notional.mul(PERP_FEE)) : notional.mul(1 + SPOT_FEE);
  if ((isPerp || side === "buy") && cost.gt(available(FUNDING))) throw new MockError(422, "insufficient_funds");
  if (!isPerp && side === "sell") {
    const held = s.positions.find((p) => p.symbol === m.symbol);
    const reserved = s.orders.filter((o) => o.status === "open" && o.symbol === m.symbol && o.side === "sell").reduce((a, o) => a.plus(o.quantity), new Decimal(0));
    if (!held || new Decimal(held.quantity).minus(reserved).lt(quantity)) throw new MockError(422, "insufficient_position");
  }

  const now = new Date().toISOString();
  const row: OrderRow = {
    id: newId("o"), symbol: m.symbol, side, type: req.type, perpSide: isPerp ? (req.perpSide ?? "long") : undefined, leverage,
    quantity: quantity.toString(), limitPrice: req.type === "limit" ? price.toFixed(m.decimals) : undefined,
    notional: notional.toFixed(2), fee: notional.mul(isPerp ? PERP_FEE : SPOT_FEE).toFixed(2), status: "open",
    waitsForOpen: req.type === "limit" && !open ? true : undefined, createdAt: now, updatedAt: now, createdById: currentMember().id,
  };
  s.orders.unshift(row);
  if (req.type === "market") {
    try {
      if (isPerp) openPerp(row, price);
      else settleSpot(row, price);
    } catch (error) {
      s.orders = s.orders.filter((o) => o !== row);
      throw error;
    }
  }
  store.save();
  fillOrders();
  return viewOrder(row, lang);
}

export function cancelOrder(id: string, lang: Lang) {
  requirePlace();
  const row = state().orders.find((o) => o.id === id);
  if (!row) throw new MockError(404, "not_found");
  if (row.status !== "open") throw new MockError(409, "not_cancellable");
  Object.assign(row, { status: "cancelled", updatedAt: new Date().toISOString() });
  store.save();
  return viewOrder(row, lang);
}

export function closePerp(id: string, lang: Lang) {
  requirePlace();
  const s = state();
  const row = s.perps.find((p) => p.id === id);
  if (!row) throw new MockError(404, "not_found");
  const m = def(row.symbol);
  const pnl = perpPnl(row);
  const price = priceOf(row.symbol);
  const fee = price.mul(row.quantity).mul(PERP_FEE);
  const back = Decimal.max(0, new Decimal(row.margin).plus(pnl).minus(fee));
  adjust(FUNDING, back);
  s.perps = s.perps.filter((p) => p !== row);
  const now = new Date().toISOString();
  s.orders.unshift({
    id: newId("o"), symbol: row.symbol, side: row.side === "long" ? "sell" : "buy", type: "market", perpSide: row.side, leverage: row.leverage,
    quantity: row.quantity, filledPrice: price.toFixed(m.decimals), notional: price.mul(row.quantity).toFixed(2), fee: fee.toFixed(2),
    status: "filled", createdAt: now, updatedAt: now, createdById: currentMember().id,
  });
  record(m, T(`Closed ${row.quantity} ${row.symbol}`, `平仓 ${row.quantity} ${row.symbol}`), back);
  store.save();
  return viewPerp({ ...row }, lang);
}

export function acknowledgePerps() {
  requirePlace();
  state().perpsAcknowledged = true;
  store.save();
}
