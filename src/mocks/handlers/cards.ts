import { http, type HttpHandler } from "msw";
import type { CardControlKey, IssueCardRequest } from "@/features/cards/types";
import * as cards from "../db/cards";
import { handle, route } from "./util";

/** Mock endpoints for the cards area. */
export const cardsHandlers: HttpHandler[] = [
  http.get(route("/cards"), handle(({ lang }) => cards.listCards(lang))),
  http.post(route("/cards"), handle(async ({ request, lang }) => cards.viewCard(cards.issue((await request.json()) as IssueCardRequest), lang), { latency: 900 })),
  http.get(route("/cards/:id"), handle(({ params, lang }) => cards.viewCard(cards.findCard(params.id), lang))),
  http.post(route("/cards/:id/freeze"), handle(async ({ request, params, lang }) => {
    const { frozen } = (await request.json()) as { frozen: boolean };
    return cards.viewCard(cards.setFrozen(params.id, frozen), lang);
  }, { latency: 250 })),
  http.patch(route("/cards/:id/limits"), handle(async ({ request, params, lang }) => {
    const { monthly, perPayment } = (await request.json()) as { monthly: string; perPayment: string };
    return cards.viewCard(cards.setLimits(params.id, monthly, perPayment), lang);
  })),
  http.patch(route("/cards/:id/controls"), handle(async ({ request, params, lang }) => {
    const { key, on } = (await request.json()) as { key: CardControlKey; on: boolean };
    return cards.viewCard(cards.setControl(params.id, key, on), lang);
  })),
  http.post(route("/cards/:id/reveal"), handle(({ params }) => cards.reveal(params.id), { latency: 500 })),
];
