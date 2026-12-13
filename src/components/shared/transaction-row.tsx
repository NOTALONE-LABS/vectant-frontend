"use client";

import {
  ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Ban, CandlestickChart, Check, Clock, CreditCard, Info, Landmark, Layers,
  Percent, Receipt, RefreshCw, X, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "use-intl";
import { Chip, RowIcon } from "@/components/ui/primitives";
import type { Transaction, TransactionKind, TransactionStatus } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { Amount } from "./amount";

export const TX_ICONS: Record<TransactionKind, LucideIcon> = {
  receive: ArrowDownLeft, send: ArrowUpRight, transfer: ArrowLeftRight, convert: RefreshCw, card: CreditCard,
  deposit: Percent, yield: Percent, loan: Layers, repayment: Landmark, trade: CandlestickChart, fee: Receipt,
};

/** Money coming in: shown green with a plus. */
export const isIncoming = (tx: Transaction) => tx.kind === "receive" || tx.kind === "yield" || tx.kind === "loan";

/** The one-line name of a transaction. */
export function useTransactionTitle() {
  const t = useTranslations("tx");
  return (tx: Transaction) => {
    if (tx.counterparty) return tx.counterparty;
    if (tx.convert) return t(tx.kind === "transfer" ? "moved" : "converted", tx.convert);
    switch (tx.kind) {
      case "transfer": return t("movedSame");
      case "deposit": return t("deposit");
      case "yield": return t("yield");
      case "loan": return t("loan");
      case "repayment": return t("repayment");
      case "trade": return t("trade");
      case "fee": return t("fee");
      default: return tx.reference;
    }
  };
}

/** Status chip. `completed` is shown only when asked for: lists hide it to stay calm. */
export function StatusChip({ status, showCompleted }: { status: TransactionStatus; showCompleted?: boolean }) {
  const t = useTranslations("tx");
  switch (status) {
    case "completed":
      return showCompleted ? <Chip variant="positive" icon={<Check strokeWidth={1.5} />}>{t("statusCompleted")}</Chip> : null;
    case "pending_approval":
      return <Chip variant="warning" icon={<Clock strokeWidth={1.5} />}>{t("statusPending")}</Chip>;
    case "failed":
      return <Chip variant="negative" icon={<X strokeWidth={1.5} />}>{t("statusFailed")}</Chip>;
    case "rejected":
      return <Chip variant="negative" icon={<X strokeWidth={1.5} />}>{t("statusRejected")}</Chip>;
    case "declined":
      return <Chip variant="negative" icon={<Ban strokeWidth={1.5} />}>{t("statusDeclined")}</Chip>;
    case "processing":
      return <Chip variant="info" icon={<Info strokeWidth={1.5} />}>{t("statusProcessing")}</Chip>;
    case "scheduled":
      return <Chip>{t("statusScheduled")}</Chip>;
  }
}

/** One row for every activity list. Incoming is green with a plus; outgoing keeps the text colour with a minus. */
export function TransactionRow({ tx, showAccount = true }: { tx: Transaction; showAccount?: boolean }) {
  const t = useTranslations("tx");
  const format = useFormat();
  const href = useLocalePath();
  const title = useTransactionTitle()(tx);
  const Icon = TX_ICONS[tx.kind];
  const when = format.when(tx.occurredAt);

  const context =
    tx.status === "pending_approval" && tx.approval
      ? t("needsApproval", { given: tx.approval.given, required: tx.approval.required })
      : tx.status === "scheduled" && tx.scheduledFor
        ? t("scheduledFor", { date: format.day(tx.scheduledFor) })
        : tx.status === "declined" && tx.declineReason
          ? tx.declineReason
          : [tx.kind === "receive" ? t("received") : tx.cardLast4 ? t("cardEnding", { last4: tx.cardLast4 }) : tx.note, when].filter(Boolean).join(" · ");

  const declined = tx.status === "declined" || tx.status === "failed" || tx.status === "rejected";

  return (
    <Link
      href={href(`/transactions/${tx.id}`)}
      className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-start transition-colors duration-fast ease-standard hover:bg-surface-sunken md:px-6 [li:last-child>&]:rounded-b-xl"
    >
      <RowIcon>
        <Icon strokeWidth={1.5} />
      </RowIcon>
      <span className="min-w-0 flex-1">
        <span className="strong block truncate">{title}</span>
        <span className="block truncate text-body-small text-text-muted">{context}</span>
      </span>
      {showAccount && (
        <span className="hidden w-[180px] shrink-0 truncate text-body-small text-text-muted md:block">
          {[tx.account.name, tx.account.code].filter(Boolean).join(" · ")}
        </span>
      )}
      <span className="grid shrink-0 justify-items-end gap-0.5 text-end">
        {/* A declined or failed payment keeps its amount in the text colour with no sign: no money moved. */}
        <Amount value={tx.amount} sign={declined ? "never" : isIncoming(tx) || tx.kind === "convert" || tx.kind === "transfer" ? "always" : "auto"} incoming={!declined && isIncoming(tx)} />
        <StatusChip status={tx.status} />
      </span>
    </Link>
  );
}
