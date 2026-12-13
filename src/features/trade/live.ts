"use client";

import Decimal from "decimal.js";
import { useMemo, useSyncExternalStore } from "react";
import { useFormat } from "@/lib/i18n/format";

/**
 * A shared clock for streaming prices. The server price refreshes every few seconds;
 * in between, each price drifts a hair either side of it so the screen feels live.
 * In production this is replaced by the venue's price stream.
 */
const TICK_MS = 1500;
let tick = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) {
    timer = setInterval(() => {
      tick++;
      listeners.forEach((l) => l());
    }, TICK_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

const useTick = () => useSyncExternalStore(subscribe, () => tick, () => 0);

const seedOf = (s: string) => [...s].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 997;
const wobble = (n: number, seed: number) => {
  const x = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};

export type Direction = "up" | "down" | "flat";

/** The live price for a market: the server price plus a small drift that changes every tick. */
export function useLivePrice(symbol: string, price: string | undefined, decimals: number, live = true) {
  const n = useTick();
  return useMemo(() => {
    if (!price) return { price: undefined, direction: "flat" as Direction };
    if (!live || n === 0) return { price, direction: "flat" as Direction };
    const seed = seedOf(symbol);
    const now = wobble(n, seed) * 0.0008;
    const before = wobble(n - 1, seed) * 0.0008;
    const value = new Decimal(price).mul(1 + now).toFixed(decimals);
    const direction: Direction = now > before ? "up" : now < before ? "down" : "flat";
    return { price: value, direction };
  }, [n, symbol, price, decimals, live]);
}

const MINUS = "−";

/** Number formatting for markets: prices in US dollars at the market's precision, signed changes, quantities. */
export function useTradeFormat() {
  const { locale, money } = useFormat();
  return useMemo(() => {
    const fmt = (min: number, max = min) => new Intl.NumberFormat(locale, { minimumFractionDigits: min, maximumFractionDigits: max });
    const sign = (n: number, text: string, always = true) => (n < 0 ? `${MINUS}${text}` : n > 0 && always ? `+${text}` : text);
    return {
      money,
      price: (value: string | number, decimals: number) => `US$${fmt(decimals).format(Number(value))}`,
      plain: (value: string | number, decimals: number) => fmt(decimals).format(Number(value)),
      quantity: (value: string | number, decimals: number) => fmt(0, decimals).format(Number(value)),
      change: (ratio: string | number) => {
        const n = Number(ratio);
        return sign(n, `${fmt(2).format(Math.abs(n) * 100)}%`);
      },
      ratio: (ratio: string | number, places = 2) => `${fmt(places).format(Number(ratio) * 100)}%`,
      compactUsd: (value: string | number) =>
        `US$${new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(Number(value))}`,
    };
  }, [locale, money]);
}

export const changeTone = (ratio: string | number) => (Number(ratio) > 0 ? "text-positive" : Number(ratio) < 0 ? "text-negative" : "text-text-muted");
export const markOf = (symbol: string) => symbol.replace("-PERP", "").replace(/^UST/, "T").slice(0, 4);
