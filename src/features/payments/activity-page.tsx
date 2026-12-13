"use client";

import { Download, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import { ErrorState } from "@/components/shared/states";
import { TransactionRow, useTransactionTitle } from "@/components/shared/transaction-row";
import { Button, IconButton } from "@/components/ui/button";
import { FilterSelect, inputClass } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/page";
import { Card } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { useCashAccounts, useTransactionPages, useWallets } from "@/lib/api/queries";
import type { Page, Transaction, TransactionKind, TransactionQuery, TransactionStatus } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { toCsv } from "./csv";
import { download, ListSkeleton, useStatusLabel } from "./shared";

const KINDS: TransactionKind[] = ["receive", "send", "transfer", "convert", "card", "deposit", "yield", "loan", "repayment", "trade", "fee"];
const STATUSES: TransactionStatus[] = ["completed", "processing", "pending_approval", "scheduled", "failed", "rejected", "declined"];

const qs = (params: object) =>
  new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)])).toString();

export function ActivityPage() {
  const t = useTranslations("payments.activity");
  const tk = useTranslations("payments.kinds");
  const title = useTransactionTitle();
  const accounts = useCashAccounts();
  const wallets = useWallets();

  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<TransactionKind | "">("");
  const [status, setStatus] = useState<TransactionStatus | "">("");
  const [accountId, setAccountId] = useState("");
  const [exporting, setExporting] = useState(false);

  // Search as you type, without a request per keystroke.
  useEffect(() => {
    const id = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(id);
  }, [search]);

  const query: Omit<TransactionQuery, "cursor"> = { q: q || undefined, kind: kind || undefined, status: status || undefined, accountId: accountId || undefined, limit: 20 };
  const pages = useTransactionPages(query);
  const items = pages.data?.pages.flatMap((p) => p.items) ?? [];
  const total = pages.data?.pages[0]?.total ?? 0;
  const filtered = Boolean(q || kind || status || accountId);

  const statusLabel = useStatusLabel();

  const accountOptions = [
    { value: "", label: t("allAccounts") },
    ...(accounts.data?.items.map((a) => ({ value: a.id, label: `${a.name} · ${a.currency}` })) ?? []),
    ...(wallets.data?.items.map((w) => ({ value: w.id, label: `${w.name} · ${w.chain}` })) ?? []),
  ];

  const exportCsv = async () => {
    setExporting(true);
    try {
      const all = await api.get<Page<Transaction>>(`/transactions?${qs({ ...query, limit: 5000 })}`);
      const rows = [
        [t("csv.date"), t("csv.description"), t("csv.type"), t("csv.account"), t("csv.amount"), t("csv.currency"), t("csv.fee"), t("csv.status"), t("csv.reference"), t("csv.id")],
        ...all.items.map((x) => [
          x.occurredAt, title(x), tk(x.kind), x.account.name, x.amount.amount, x.amount.asset, x.fee?.amount ?? "", statusLabel(x.status), x.reference, x.id,
        ]),
      ];
      download(`vectant-activity-${new Date().toISOString().slice(0, 10)}.csv`, `﻿${toCsv(rows)}`, "text/csv;charset=utf-8");
      toast(t("exported", { count: all.items.length }));
    } catch {
      toast(t("exportFailed"));
    } finally {
      setExporting(false);
    }
  };

  const clear = () => {
    setSearch("");
    setQ("");
    setKind("");
    setStatus("");
    setAccountId("");
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1 basis-[240px]">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("search")}
            className={cn(inputClass, "h-[36px] border-border ps-[36px] text-body-small")}
          />
        </div>
        <FilterSelect
          label={t("type")}
          value={kind}
          onChange={(e) => setKind(e.target.value as TransactionKind | "")}
          options={[{ value: "", label: t("allTypes") }, ...KINDS.map((k) => ({ value: k, label: tk(k) }))]}
        />
        <FilterSelect
          label={t("status")}
          value={status}
          onChange={(e) => setStatus(e.target.value as TransactionStatus | "")}
          options={[{ value: "", label: t("allStatuses") }, ...STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))]}
        />
        <FilterSelect label={t("account")} value={accountId} onChange={(e) => setAccountId(e.target.value)} options={accountOptions} className="max-w-[240px]" />
        {filtered && (
          <IconButton size="sm" aria-label={t("clear")} onClick={clear}>
            <X strokeWidth={1.5} />
          </IconButton>
        )}
        <Button size="sm" className="ms-auto" onClick={exportCsv} loading={exporting} disabled={total === 0}>
          <Download strokeWidth={1.5} />
          {t("export")}
        </Button>
      </div>

      <Card aria-label={t("listLabel")}>
        {pages.error ? (
          <ErrorState error={pages.error} onRetry={() => pages.refetch()} />
        ) : !pages.data ? (
          <ListSkeleton rows={6} />
        ) : items.length === 0 ? (
          filtered ? (
            <EmptyState title={t("noMatchTitle")} body={t("noMatchBody")} action={<Button onClick={clear}>{t("clear")}</Button>} />
          ) : (
            <EmptyState title={t("emptyTitle")} body={t("emptyBody")} />
          )
        ) : (
          <>
            <p className="px-4 pb-2 pt-4 text-body-small text-text-muted md:px-6" aria-live="polite">
              {t("count", { count: total })}
            </p>
            <ul className={cn(pages.isPlaceholderData && "opacity-60 transition-opacity")}>
              {items.map((x) => (
                <li key={x.id} className="border-t border-border">
                  <TransactionRow tx={x} />
                </li>
              ))}
            </ul>
            {pages.hasNextPage && (
              <div className="border-t border-border p-3 text-center">
                <Button variant="ghost" loading={pages.isFetchingNextPage} onClick={() => pages.fetchNextPage()}>
                  {t("more")}
                </Button>
              </div>
            )}
          </>
        )}
      </Card>
    </>
  );
}
