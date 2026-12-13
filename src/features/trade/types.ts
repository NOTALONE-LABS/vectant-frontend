import type { Money } from "@/lib/money";

/** What the API returns for the trade area. Prices are decimal strings in US dollars. */

export type MarketCategory = "crypto" | "stocks" | "bonds" | "commodities" | "perps";
export type CandleRange = "1D" | "1W" | "1M" | "1Y";
export type OrderSide = "buy" | "sell";
export type OrderType = "market" | "limit";
export type PerpSide = "long" | "short";

export interface Market {
  symbol: string;
  name: string;
  category: MarketCategory;
  /** Short line under the name: exchange, maturity or contract. */
  venue: string;
  price: string;
  /** Change over 24 hours as a ratio, e.g. "-0.0123". */
  change: string;
  /** Places shown for the price. */
  decimals: number;
  /** Places accepted for the quantity. */
  quantityDecimals: number;
  /** What one unit is called, e.g. "shares", "oz". */
  unit: string;
  open: boolean;
  /** Set while closed: when trading starts again. */
  nextOpenAt?: string;
  /** Last 24 hours of prices for the sparkline. */
  spark: number[];
  maxLeverage?: number;
  /** Perps: funding rate per 8 hours, as a ratio. */
  fundingRate?: string;
  /** Bonds: yield to maturity, as a ratio. */
  yield?: string;
  /** For perps, the spot market they track. */
  underlying?: string;
}

export interface MarketDetail extends Market {
  about: string;
  high: string;
  low: string;
  /** 24h volume in US dollars. */
  volume: string;
  hours: string;
}

export interface Candle {
  /** Seconds since the epoch, as the chart expects. */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface BookLevel {
  price: string;
  quantity: string;
}

export interface Book {
  bids: BookLevel[];
  asks: BookLevel[];
  trades: { price: string; quantity: string; side: OrderSide; at: string }[];
}

export interface Position {
  symbol: string;
  name: string;
  category: MarketCategory;
  quantity: string;
  unit: string;
  quantityDecimals: number;
  averagePrice: string;
  price: string;
  decimals: number;
  value: Money;
  /** Gain or loss against the average price. */
  pnl: Money;
  pnlRatio: string;
}

export interface PerpPosition {
  id: string;
  symbol: string;
  name: string;
  side: PerpSide;
  quantity: string;
  quantityDecimals: number;
  entryPrice: string;
  price: string;
  decimals: number;
  leverage: number;
  margin: Money;
  pnl: Money;
  pnlRatio: string;
  liquidationPrice: string;
}

export interface Portfolio {
  value: Money;
  dayChange: Money;
  dayChangeRatio: string;
  /** Cash in the trading account's funding account that can be spent now. */
  buyingPower: Money;
  fundingAccount: string;
  positions: Position[];
  perps: PerpPosition[];
  /** Whether this business has accepted the perps risk statement. */
  perpsAcknowledged: boolean;
}

export type OrderStatus = "open" | "filled" | "cancelled";

export interface Order {
  id: string;
  symbol: string;
  name: string;
  category: MarketCategory;
  side: OrderSide;
  type: OrderType;
  /** Perps only. */
  perpSide?: PerpSide;
  leverage?: number;
  quantity: string;
  quantityDecimals: number;
  unit: string;
  limitPrice?: string;
  filledPrice?: string;
  decimals: number;
  /** Total in US dollars at the order or fill price, before the fee. */
  notional: Money;
  fee: Money;
  status: OrderStatus;
  /** Limit orders placed while the market was closed wait for the open. */
  waitsForOpen?: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface PlaceOrder {
  symbol: string;
  type: OrderType;
  /** Spot: buy or sell. */
  side?: OrderSide;
  /** Perps: long or short. */
  perpSide?: PerpSide;
  quantity: string;
  limitPrice?: string;
  leverage?: number;
}
