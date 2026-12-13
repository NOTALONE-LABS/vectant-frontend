"use client";

import { ArrowDownLeft, ArrowUpRight, Clock, CreditCard, Info, RefreshCw, X, type LucideIcon } from "lucide-react";
import { useTranslations } from "use-intl";
import { Chip, RowIcon } from "@/components/ui/primitives";
import type { Transaction, TransactionKind } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { Amount } from "./amount";

const ICONS: Record<TransactionKind, LucideIcon> = { receive: ArrowDownLeft, send: ArrowUpRight, convert: RefreshCw, card: CreditCard };

/** One row for every activity list. Incoming is green with a plus; outgoing keeps the text colour with a minus. */
export function TransactionRow({ tx, onOpen }: { tx: Transaction; onOpen: (tx: Transaction) => void }) {
  const t = useTranslations("tx");
  const format = useFormat();
  const Icon = ICONS[tx.kind];
  const when = format.when(tx.occurredAt);

  const title = tx.counterparty ?? (tx.convert ? t("converted", tx.convert) : "");
  const context =
    tx.status === "pending_approval" && tx.approvals
      ? t("needsApproval", tx.approvals)
      : [tx.kind === "receive" ? t("received") : tx.cardLast4 ? t("cardEnding", { last4: tx.cardLast4 }) : tx.note, when].filter(Boolean).join(" · ");

  // A chip appears only when the status is not "completed".
  const chip =
    tx.status === "pending_approval" ? (
      <Chip variant="warning" icon={<Clock strokeWidth={1.5} />}>{t("statusPending")}</Chip>
    ) : tx.status === "failed" ? (
      <Chip variant="negative" icon={<X strokeWidth={1.5} />}>{t("statusFailed")}</Chip>
    ) : tx.status === "processing" ? (
      <Chip variant="info" icon={<Info strokeWidth={1.5} />}>{t("statusProcessing")}</Chip>
    ) : tx.status === "scheduled" ? (
      <Chip>{t("statusScheduled")}</Chip>
    ) : null;

  return (
    <button
      onClick={() => onOpen(tx)}
      className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-start transition-colors duration-fast ease-standard hover:bg-surface-sunken md:px-6 [li:last-child>&]:rounded-b-xl"
    >
      <RowIcon>
        <Icon strokeWidth={1.5} />
      </RowIcon>
      <span className="min-w-0 flex-1">
        <span className="strong block truncate">{title}</span>
        <span className="block truncate text-body-small text-text-muted">{context}</span>
      </span>
      <span className="hidden w-[180px] shrink-0 truncate text-body-small text-text-muted md:block">
        {[tx.account.name, tx.account.code].filter(Boolean).join(" · ")}
      </span>
      <span className="grid shrink-0 justify-items-end gap-0.5 text-end">
        <Amount value={tx.amount} sign={tx.kind === "convert" || tx.kind === "receive" ? "always" : "auto"} incoming={tx.kind === "receive"} />
        {chip}
      </span>
    </button>
  );
}
