import { http, type HttpHandler } from "msw";
import type { CandleRange, PlaceOrder } from "@/features/trade/types";
import { MockError } from "../db/core";
import { acknowledgePerps, book, cancelOrder, candles, closePerp, listMarkets, marketDetail, orders, placeOrder, portfolio } from "../db/trade";
import { handle, query, route } from "./util";

const RANGES: CandleRange[] = ["1D", "1W", "1M", "1Y"];

/** Mock endpoints for the trade area. */
export const tradeHandlers: HttpHandler[] = [
  http.get(route("/trade/markets"), handle(({ request, lang }) => ({ items: listMarkets(lang, query(request).get("category")) }), { latency: 150 })),
  http.get(route("/trade/markets/:symbol"), handle(({ params, lang }) => marketDetail(params.symbol, lang), { latency: 150 })),
  http.get(
    route("/trade/markets/:symbol/candles"),
    handle(({ request, params }) => {
      const range = query(request).get("range") as CandleRange;
      if (!RANGES.includes(range)) throw new MockError(400, "invalid_amount");
      return { items: candles(params.symbol, range) };
    }),
  ),
  http.get(route("/trade/markets/:symbol/book"), handle(({ params }) => book(params.symbol), { latency: 80 })),
  http.get(route("/trade/portfolio"), handle(({ lang }) => portfolio(lang))),
  http.get(route("/trade/orders"), handle(({ request, lang }) => ({ items: orders(lang, query(request).get("status") === "history" ? "history" : "open") }))),
  http.post(
    route("/trade/orders"),
    handle(async ({ request, lang }) => placeOrder((await request.json()) as PlaceOrder, lang), { latency: 500 }),
  ),
  http.post(route("/trade/orders/:id/cancel"), handle(({ params, lang }) => cancelOrder(params.id, lang))),
  http.post(route("/trade/perps/:id/close"), handle(({ params, lang }) => closePerp(params.id, lang), { latency: 500 })),
  http.post(route("/trade/perps/acknowledge"), handle(() => acknowledgePerps())),
];
