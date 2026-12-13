"use client";

import { Download, LifeBuoy, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { CopyButton } from "@/components/shared/copy";
import { ErrorState, NotFoundState } from "@/components/shared/states";
import { isIncoming, StatusChip, TX_ICONS, useTransactionTitle } from "@/components/shared/transaction-row";
import { Button } from "@/components/ui/button";
import { Alert, KeyValues, Timeline } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page";
import { Card, CardHeader, RowIcon, Skeleton } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { openChat } from "@/features/chat/store";
import { openMoveFlow } from "@/features/move/store";
import { useAccess } from "@/lib/access";
import { ApiError } from "@/lib/api/client";
import { useErrorMessage } from "@/lib/api/errors";
import { useCancelTransaction, useDecide, useMe, useTransaction } from "@/lib/api/queries";
import type { Transaction } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { negate } from "@/lib/money";
import { ApprovalSummary, ConfirmDialog, DecisionDialog, download, useDateTime, useStatusLabel } from "./shared";

/** One page for every kind of transaction: what, who, where it is now, and what you can do. */
export function TransactionPage({ id }: { id: string }) {
  const t = useTranslations("payments.detail");
  const { data: tx, error, refetch } = useTransaction(id);

  if (error) {
    return (
      <>
        <PageHeader title={t("title")} back={{ href: "/payments", label: t("back") }} />
        <Card>{error instanceof ApiError && error.status === 404 ? <NotFoundState /> : <ErrorState error={error} onRetry={refetch} />}</Card>
      </>
    );
  }
  if (!tx) return <DetailSkeleton />;
  return <Detail tx={tx} />;
}

function Detail({ tx }: { tx: Transaction }) {
  const t = useTranslations("payments.detail");
  const tl = useTranslations("common.timeline");
  const tk = useTranslations("payments.kinds");
  const format = useFormat();
  const when = useDateTime();
  const title = useTransactionTitle()(tx);
  const { can } = useAccess();
  const router = useRouter();
  const href = useLocalePath();
  const errorMessage = useErrorMessage();
  const statusLabel = useStatusLabel();
  const decide = useDecide();
  const cancel = useCancelTransaction();
  const [decision, setDecision] = useState<"approve" | "reject" | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const Icon = TX_ICONS[tx.kind];
  const failed = tx.status === "failed" || tx.status === "declined" || tx.status === "rejected";
  const incoming = !failed && isIncoming(tx);
  const { data: me } = useMe();
  // Anyone who can pay may cancel a scheduled payment; only the person who asked may withdraw an approval request.
  const cancellable =
    can("payments.initiate") && (tx.status === "scheduled" || (tx.status === "pending_approval" && tx.approval?.requestedBy === me?.user.name));
  const outgoingSend = tx.kind === "send";
  const subject = `${format.money({ ...tx.amount, amount: tx.amount.amount.replace(/^-/, "") })} · ${title}`;

  const details: { label: string; value: ReactNode }[] = [
    { label: t("type"), value: tk(tx.kind) },
    tx.kind === "receive" ? { label: t("to"), value: tx.account.name } : { label: t("from"), value: [tx.account.name, tx.account.code].filter(Boolean).join(" · ") },
  ];
  if (tx.counterparty && tx.kind !== "receive") details.push({ label: t("toParty"), value: tx.recipientId ? <Link className="text-accent-text hover:underline" href={href(`/payments/recipients/${tx.recipientId}`)}>{tx.counterparty}</Link> : tx.counterparty });
  if (tx.counterparty && tx.kind === "receive") details.push({ label: t("fromParty"), value: tx.counterparty });
  if (tx.counterAmount) details.push({ label: tx.kind === "send" ? t("recipientGets") : tx.kind === "card" ? t("original") : t("otherSide"), value: <Amount value={tx.counterAmount.amount.startsWith("-") ? negate(tx.counterAmount) : tx.counterAmount} /> });
  if (tx.rate) details.push({ label: t("rate"), value: tx.convert ? `1 ${tx.convert.from} = ${tx.rate} ${tx.convert.to}` : tx.counterAmount ? `1 ${tx.amount.asset} = ${tx.rate} ${tx.counterAmount.asset}` : tx.rate });
  if (tx.fee) details.push({ label: t("fee"), value: Number(tx.fee.amount) === 0 ? t("noFee") : <Amount value={tx.fee} /> });
  if (tx.cardLast4) details.push({ label: t("card"), value: <Link className="text-accent-text hover:underline" href={href(`/cards/${tx.cardId}`)}>{t("cardEnding", { last4: tx.cardLast4 })}</Link> });
  if (tx.merchantCategory) details.push({ label: t("category"), value: tx.merchantCategory });
  if (tx.note) details.push({ label: t("note"), value: tx.note });
  if (tx.scheduledFor) details.push({ label: t("scheduledFor"), value: when(tx.scheduledFor) });
  details.push({ label: t("date"), value: when(tx.occurredAt) });
  if (tx.createdBy && tx.createdBy !== "Vectant") details.push({ label: t("createdBy"), value: tx.createdBy });

  const steps = tx.timeline.map((s) => {
    const name = s.key === "approval" && s.state === "done" ? tl("approved") : tl(s.key);
    const detail =
      s.key === "approval" && tx.approval
        ? [t("approvalCount", { given: tx.approval.given, required: tx.approval.required }), s.at && when(s.at)].filter(Boolean).join(" · ")
        : [s.detail, s.at && when(s.at)].filter(Boolean).join(" · ");
    return { state: s.state, title: name, detail: detail || undefined };
  });

  const receipt = () => {
    const rows: [string, string][] = [
      [t("receipt.amount"), format.money(tx.amount, "auto")],
      ...details.filter((d) => typeof d.value === "string").map((d) => [d.label, d.value as string] as [string, string]),
      [t("receipt.status"), statusLabel(tx.status)],
      [t("reference"), tx.reference],
      [t("transactionId"), tx.id],
    ];
    if (tx.counterparty) rows.splice(1, 0, [t("receipt.party"), tx.counterparty]);
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(t("receipt.title"))} ${esc(tx.reference)}</title>
<style>body{font:14px/1.5 system-ui,sans-serif;max-width:560px;margin:40px auto;color:#14161a}h1{font-size:20px}td{padding:6px 0;border-bottom:1px solid #e3e6eb;vertical-align:top}td:first-child{color:#5b6270;width:40%}td:last-child{text-align:right}</style></head>
<body><h1>Vectant · ${esc(t("receipt.title"))}</h1><table>${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table>
<p style="color:#5b6270">${esc(t("receipt.issued", { date: when(new Date().toISOString()) }))}</p></body></html>`;
    download(`vectant-receipt-${tx.reference}.html`, html, "text/html;charset=utf-8");
  };

  const help = () =>
    openChat({ type: "transaction", id: tx.id, title, detail: [format.money(tx.amount), tx.failureReason ?? tx.declineReason].filter(Boolean).join(" · ") });

  const doCancel = () =>
    cancel.mutate(tx.id, {
      onSuccess: () => {
        setCancelling(false);
        toast(t("cancelled"));
        router.push(href("/payments"));
      },
    });

  return (
    <>
      <PageHeader title={title} back={{ href: "/payments", label: t("back") }} meta={<StatusChip status={tx.status} showCompleted />} />

      <div className="grid items-start gap-5 md:gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid gap-5 md:gap-6">
          <Card className="grid gap-5 p-5 md:p-6">
            <div className="flex items-center gap-3">
              <RowIcon tone={failed ? "negative" : tx.status === "pending_approval" ? "warning" : "neutral"}>
                <Icon strokeWidth={1.5} />
              </RowIcon>
              <div className="min-w-0">
                <Amount
                  value={tx.amount}
                  size="xl"
                  incoming={incoming}
                  sign={failed ? "never" : incoming || tx.kind === "convert" || tx.kind === "transfer" ? "always" : "auto"}
                />
                <p className="text-body-small text-text-muted">{when(tx.occurredAt)}</p>
              </div>
            </div>

            {tx.status === "failed" && (
              <Alert tone="negative" title={tx.failureReason ?? t("failedTitle")}>
                <p>{t("failedBody")}</p>
                {tx.supportRef && <p className="font-mono text-mono">{t("supportRef", { ref: tx.supportRef })}</p>}
              </Alert>
            )}
            {tx.status === "declined" && <Alert tone="negative" title={t("declinedTitle")}>{tx.declineReason}</Alert>}
            {tx.status === "rejected" && <Alert tone="negative" title={t("rejectedTitle")}>{t("rejectedBody")}</Alert>}
            {tx.status === "scheduled" && tx.scheduledFor && <Alert title={t("scheduledTitle", { date: format.day(tx.scheduledFor) })}>{t("scheduledBody")}</Alert>}

            <KeyValues items={details} />

            <div className="grid gap-3 border-t border-border pt-4 text-body-small">
              <MonoRow label={t("reference")} value={tx.reference} />
              <MonoRow label={t("transactionId")} value={tx.id} />
            </div>

            <div className="flex flex-wrap gap-2">
              {tx.status === "failed" && outgoingSend && can("payments.initiate") && (
                <Button
                  variant="primary"
                  onClick={() => openMoveFlow({ kind: "send", recipientId: tx.recipientId, fromHoldingId: tx.account.id, amount: tx.amount.amount.replace(/^-/, "") })}
                >
                  <RotateCcw strokeWidth={1.5} />
                  {t("tryAgain")}
                </Button>
              )}
              {tx.status === "completed" && outgoingSend && tx.recipientId && can("payments.initiate") && (
                <Button onClick={() => openMoveFlow({ kind: "send", recipientId: tx.recipientId, fromHoldingId: tx.account.id })}>
                  <RotateCcw strokeWidth={1.5} />
                  {t("sendAgain")}
                </Button>
              )}
              <Button onClick={receipt}>
                <Download strokeWidth={1.5} />
                {t("receipt.download")}
              </Button>
              <Button variant="ghost" onClick={help}>
                <LifeBuoy strokeWidth={1.5} />
                {t("help")}
              </Button>
              {cancellable && (
                <Button variant="ghost" onClick={() => setCancelling(true)}>
                  {tx.status === "scheduled" ? t("cancelScheduled") : t("withdraw")}
                </Button>
              )}
            </div>
          </Card>
        </div>

        <div className="grid gap-5 md:gap-6">
          {tx.approval && (
            <Card>
              <CardHeader title={t("approvals")} />
              <div className="grid gap-4 px-4 pb-5 md:px-6">
                <ApprovalSummary approval={tx.approval} />
                {tx.approval.canApprove && (
                  <div className="grid grid-cols-2 gap-2">
                    <Button onClick={() => setDecision("reject")}>{t("reject")}</Button>
                    <Button variant="primary" onClick={() => setDecision("approve")}>
                      {t("approve")}
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          )}
          <Card>
            <CardHeader title={t("progress")} />
            <div className="px-4 pb-5 md:px-6">
              <Timeline steps={steps} />
            </div>
          </Card>
        </div>
      </div>

      <DecisionDialog
        decision={decision}
        onOpenChange={(open) => !open && setDecision(null)}
        subject={subject}
        onDecide={(d) => decide.mutateAsync({ id: tx.id, decision: d })}
      />
      <ConfirmDialog
        open={cancelling}
        onOpenChange={setCancelling}
        title={tx.status === "scheduled" ? t("cancelScheduled") : t("withdraw")}
        body={tx.status === "scheduled" ? t("cancelScheduledBody") : t("withdrawBody")}
        confirm={tx.status === "scheduled" ? t("cancelScheduled") : t("withdraw")}
        onConfirm={doCancel}
        busy={cancel.isPending}
        error={cancel.error ? errorMessage(cancel.error) : undefined}
      />
    </>
  );
}

function MonoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-text-muted">{label}</span>
      <span className="flex min-w-0 items-center gap-1">
        <span className="truncate font-mono text-mono">{value}</span>
        <CopyButton value={value} label={label} />
      </span>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-5 md:gap-6">
      <Skeleton className="h-8 w-[240px]" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-[420px] !rounded-xl" />
        <Skeleton className="h-[260px] !rounded-xl" />
      </div>
    </div>
  );
}
