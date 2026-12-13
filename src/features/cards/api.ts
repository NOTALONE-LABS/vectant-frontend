"use client";

import { api } from "@/lib/api/client";
import { useApiMutation, useApiQuery } from "@/lib/api/queries";
import type { CardControlKey, CardList, CardSecrets, IssueCardRequest, PayCard } from "./types";

export const useCards = () => useApiQuery<CardList>(["cards"], "/cards");
export const useCard = (id: string) => useApiQuery<PayCard>(["cards", id], `/cards/${id}`);

export const useFreezeCard = () => useApiMutation(({ id, frozen }: { id: string; frozen: boolean }) => api.post<PayCard>(`/cards/${id}/freeze`, { frozen }));
export const useCardLimits = () =>
  useApiMutation(({ id, monthly, perPayment }: { id: string; monthly: string; perPayment: string }) => api.patch<PayCard>(`/cards/${id}/limits`, { monthly, perPayment }));
export const useCardControl = () =>
  useApiMutation(({ id, key, on }: { id: string; key: CardControlKey; on: boolean }) => api.patch<PayCard>(`/cards/${id}/controls`, { key, on }));
export const useIssueCard = () => useApiMutation((body: IssueCardRequest) => api.post<PayCard>("/cards", body));

/**
 * Fetches the full card details after the identity check. Deliberately not a query:
 * the result must never land in the shared cache.
 */
export const revealCard = (id: string) => api.post<CardSecrets>(`/cards/${id}/reveal`);
