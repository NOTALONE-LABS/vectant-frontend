import { http, type HttpHandler } from "msw";
import * as earn from "../db/earn";
import { handle, route, type HandlerArgs } from "./util";

/** Every earn call first pays out redemptions that are due, so balances are current. */
const settled = (fn: (args: HandlerArgs) => unknown) => (args: HandlerArgs) => {
  earn.settle();
  return fn(args);
};

/** Mock endpoints for the earn area. */
export const earnHandlers: HttpHandler[] = [
  http.get(route("/earn/products"), handle(settled(({ lang }) => earn.listProducts(lang)))),
  http.get(route("/earn/products/:id"), handle(settled(({ params, lang }) => earn.getProduct(params.id, lang)))),
  http.get(route("/earn/positions"), handle(settled(({ lang }) => earn.listPositions(lang)))),
  http.post(route("/earn/deposits"), handle(settled(async ({ request }) => earn.deposit(await request.json())), { latency: 700 })),
  http.post(route("/earn/redemptions"), handle(settled(async ({ request }) => earn.redeem(await request.json())), { latency: 700 })),
];
