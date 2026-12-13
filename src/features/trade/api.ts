"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { useApiMutation, useApiQuery } from "@/lib/api/queries";
import type { Book, Candle, CandleRange, Market, MarketCategory, MarketDetail, Order, PerpPosition, PlaceOrder, Portfolio } from "./types";

/** Prices refresh from the server this often; the ticker moves them in between. */
const PRICE_REFRESH = 10_000;

export const useMarkets = (category?: MarketCategory) =>
  useApiQuery<{ items: Market[] }>(["trade", "markets", category ?? "all"], `/trade/markets${category ? `?category=${category}` : ""}`, { refetchInterval: PRICE_REFRESH });

export const useMarket = (symbol: string) =>
  useApiQuery<MarketDetail>(["trade", "market", symbol], `/trade/markets/${encodeURIComponent(symbol)}`, { refetchInterval: PRICE_REFRESH });

/** Candles don't depend on the language, so they skip the locale key. */
export const useCandles = (symbol: string, range: CandleRange) =>
  useQuery({
    queryKey: ["trade", "candles", symbol, range],
    queryFn: () => api.get<{ items: Candle[] }>(`/trade/markets/${encodeURIComponent(symbol)}/candles?range=${range}`),
    refetchInterval: 60_000,
  });

export const useBook = (symbol: string, enabled: boolean) =>
  useQuery({
    queryKey: ["trade", "book", symbol],
    queryFn: () => api.get<Book>(`/trade/markets/${encodeURIComponent(symbol)}/book`),
    refetchInterval: 2_000,
    enabled,
  });

export const usePortfolio = () => useApiQuery<Portfolio>(["trade", "portfolio"], "/trade/portfolio", { refetchInterval: PRICE_REFRESH });
export const useOrders = (status: "open" | "history") =>
  useApiQuery<{ items: Order[] }>(["trade", "orders", status], `/trade/orders?status=${status}`, { refetchInterval: PRICE_REFRESH });

export const usePlaceOrder = () => useApiMutation((body: PlaceOrder) => api.post<Order>("/trade/orders", body));
export const useCancelOrder = () => useApiMutation((id: string) => api.post<Order>(`/trade/orders/${id}/cancel`));
export const useClosePerp = () => useApiMutation((id: string) => api.post<PerpPosition>(`/trade/perps/${id}/close`));
export const useAcknowledgePerps = () => useApiMutation(() => api.post("/trade/perps/acknowledge"));
