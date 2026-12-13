import { http, type HttpHandler } from "msw";
import * as borrow from "../db/borrow";
import { handle, route } from "./util";

/** Mock endpoints for the borrow area. */
export const borrowHandlers: HttpHandler[] = [
  http.get(route("/loans"), handle(({ lang }) => borrow.listLoans(lang))),
  http.get(route("/loans/:id"), handle(({ params, lang }) => borrow.getLoan(params.id, lang))),
  http.post(route("/loans"), handle(async ({ request }) => borrow.openLoan(await request.json()), { latency: 800 })),
  http.post(route("/loans/:id/repay"), handle(async ({ params, request }) => borrow.repay(params.id, await request.json()), { latency: 700 })),
  http.post(route("/loans/:id/collateral"), handle(async ({ params, request }) => borrow.addCollateral(params.id, await request.json()), { latency: 700 })),
];
