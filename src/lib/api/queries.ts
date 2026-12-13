"use client";

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "use-intl";
import { api } from "./client";
import type {
  AccountProduct,
  AttentionItem, BalanceSummary, CashAccount, Cashflow, CashflowPeriod, Holding, Listed, Me, Member, Notification, Page,
  Quote, QuoteRequest, Rates, Recipient, Role, SendRequest, Transaction, TransactionQuery, TransferRequest, Wallet,
} from "./types";

/** Query keys end with the locale because the API localises the names it returns. */
export function useApiQuery<T>(key: readonly unknown[], path: string | null, options: { refetchInterval?: number | false } = {}) {
  const locale = useLocale();
  return useQuery({
    queryKey: [...key, locale],
    queryFn: () => api.get<T>(path!),
    enabled: path !== null,
    ...options,
  });
}

/** A mutation that refreshes all data afterwards, so balances and lists never go stale. */
export function useApiMutation<TBody, TResult>(fn: (body: TBody) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => queryClient.invalidateQueries() });
}

const qs = (params: object) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)])).toString();
  return s ? `?${s}` : "";
};

/* ---------------------------------------------------------------- session */
export const useMe = () => useApiQuery<Me>(["me"], "/me");
export const useSignIn = () => useApiMutation((body: { method: "google" | "passkey" | "email"; email?: string }) => api.post("/session", body));
export const useSignOut = () => useApiMutation(() => api.delete("/session"));
export const useStepUp = () => useMutation({ mutationFn: (body: { method: "passkey" | "code"; code?: string }) => api.post<{ token: string }>("/step-up", body) });
export const useSwitchBusiness = () => useApiMutation((businessId: string) => api.post("/businesses/switch", { businessId }));

/* ---------------------------------------------------------------- balances */
export const useBalanceSummary = () => useApiQuery<BalanceSummary>(["balances", "summary"], "/balances/summary");
export const useCashflow = (period: CashflowPeriod) => useApiQuery<Cashflow>(["cashflow", period], `/cashflow?period=${period}`);
export const useAttention = () => useApiQuery<{ items: AttentionItem[] }>(["attention"], "/attention");
export const useRates = () => useApiQuery<Rates>(["rates"], "/rates");
export const useHoldings = () => useApiQuery<{ items: Holding[] }>(["holdings"], "/holdings");

/* ---------------------------------------------------------------- accounts and wallets */
export const useCashAccounts = () => useApiQuery<Listed<CashAccount>>(["accounts"], "/accounts");
export const useCashAccount = (id: string) => useApiQuery<CashAccount>(["accounts", id], `/accounts/${id}`);
export const useAccountProducts = () => useApiQuery<{ items: AccountProduct[] }>(["account-products"], "/accounts/products");
export const useOpenAccount = () => useApiMutation((body: { currency: string; name?: string }) => api.post<CashAccount>("/accounts", body));
export const useWallets = () => useApiQuery<Listed<Wallet>>(["wallets"], "/wallets");
export const useWallet = (id: string) => useApiQuery<Wallet>(["wallets", id], `/wallets/${id}`);
export const useCreateWallet = () => useApiMutation((body: { chain: string; name: string }) => api.post<Wallet>("/wallets", body));

/* ---------------------------------------------------------------- transactions */
export const useRecentTransactions = (limit: number) => useApiQuery<Page<Transaction>>(["transactions", "recent", limit], `/transactions?limit=${limit}`);
export const useTransactionList = (query: TransactionQuery) =>
  useApiQuery<Page<Transaction>>(["transactions", "list", query], `/transactions${qs(query)}`);

/** Paged activity for long lists. */
export function useTransactionPages(query: Omit<TransactionQuery, "cursor">) {
  const locale = useLocale();
  return useInfiniteQuery({
    queryKey: ["transactions", "pages", query, locale],
    queryFn: ({ pageParam }) => api.get<Page<Transaction>>(`/transactions${qs({ ...query, cursor: pageParam })}`),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor,
    placeholderData: keepPreviousData,
  });
}

export const useTransaction = (id: string) =>
  useApiQuery<Transaction>(["transactions", id], `/transactions/${id}`, { refetchInterval: 5000 });
export const useCancelTransaction = () => useApiMutation((id: string) => api.post<Transaction>(`/transactions/${id}/cancel`));

/* ---------------------------------------------------------------- money movement */
export const useQuote = (req: QuoteRequest | null) => {
  const locale = useLocale();
  return useQuery({
    queryKey: ["quote", req, locale],
    queryFn: () => api.post<Quote>("/quotes", req),
    enabled: req !== null && Number(req.amount) > 0,
    placeholderData: keepPreviousData,
    // Refresh shortly before the rate runs out.
    refetchInterval: (q) => (q.state.data ? Math.max(1000, Date.parse(q.state.data.expiresAt) - Date.now() - 500) : false),
    staleTime: 0,
  });
};
export const useSend = () => useApiMutation((body: SendRequest) => api.post<Transaction>("/payments", body));
export const useTransfer = () => useApiMutation((body: TransferRequest) => api.post<Transaction>("/transfers", body));

/* ---------------------------------------------------------------- approvals */
export const useApprovals = () =>
  useApiQuery<{ waitingForMe: Transaction[]; requestedByMe: Transaction[]; others: Transaction[] }>(["approvals"], "/approvals");
export const useDecide = () =>
  useApiMutation(({ id, decision }: { id: string; decision: "approve" | "reject" }) => api.post<Transaction>(`/approvals/${id}/${decision}`));

/* ---------------------------------------------------------------- recipients */
export const useRecipients = () => useApiQuery<{ items: Recipient[] }>(["recipients"], "/recipients");
export const useRecipient = (id: string) => useApiQuery<Recipient>(["recipients", id], `/recipients/${id}`);
export interface NewRecipient {
  name: string;
  type: Recipient["type"];
  relationship?: Recipient["relationship"];
  email?: string;
  country: string;
  methods: { kind: "bank" | "wallet"; currency: string; chain?: string; country?: string; details: { label: string; value: string }[] }[];
}
export const useCreateRecipient = () => useApiMutation((body: NewRecipient) => api.post<Recipient>("/recipients", body));
export const useDeleteRecipient = () => useApiMutation((id: string) => api.delete(`/recipients/${id}`));

/* ---------------------------------------------------------------- team and notifications */
export const useMembers = () => useApiQuery<{ items: Member[]; roles: Record<Role, string> }>(["members"], "/members");
export const useNotifications = () => useApiQuery<{ items: Notification[] }>(["notifications"], "/notifications", { refetchInterval: 30_000 });
export const useMarkNotificationsRead = () => useApiMutation((ids?: string[]) => api.post("/notifications/read", { ids }));
