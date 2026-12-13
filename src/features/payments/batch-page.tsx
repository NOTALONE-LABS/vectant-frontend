"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { ErrorState, NotFoundState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page";
import { Avatar, Card, CardHeader, Skeleton } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api/client";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { initials } from "@/lib/utils";
import { useBatch, useDecideBatch, type Batch } from "./api";
import { ApprovalSummary, BatchRowChip, BatchStatusChip, DecisionDialog, useDateTime } from "./shared";

export function BatchPage({ id }: { id: string }) {
  const t = useTranslations("payments.batch");
  const { data, error, refetch } = useBatch(id);
  if (error) {
    return (
      <>
        <PageHeader title={t("title")} back={{ href: "/payments/batch", label: t("back") }} />
        <Card>{error instanceof ApiError && error.status === 404 ? <NotFoundState /> : <ErrorState error={error} onRetry={refetch} />}</Card>
      </>
    );
  }
  if (!data) {
    return (
      <div aria-busy="true" className="grid gap-5">
        <Skeleton className="h-8 w-[240px]" />
        <Skeleton className="h-[320px] !rounded-xl" />
      </div>
    );
  }
  return <Detail batch={data} />;
}

function Detail({ batch: b }: { batch: Batch }) {
  const t = useTranslations("payments.batch");
  const format = useFormat();
  const when = useDateTime();
  const href = useLocalePath();
  const decide = useDecideBatch();
  const [decision, setDecision] = useState<"approve" | "reject" | null>(null);
  const failed = b.rows.filter((r) => r.status === "failed").length;

  return (
    <>
      <PageHeader title={b.name} back={{ href: "/payments/batch", label: t("back") }} meta={<BatchStatusChip status={b.status} />} />

      {(b.status === "partial" || b.status === "failed") && (
        <Alert tone={b.status === "failed" ? "negative" : "warning"} title={t("someFailed", { count: failed })}>
          {t("someFailedBody")}
        </Alert>
      )}
      {b.status === "pending_approval" && <Alert title={t("waitingTitle")}>{t("waitingBody")}</Alert>}

      <div className="grid items-start gap-5 md:gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader title={t("payments")} />
          <ul>
            {b.rows.map((r) => {
              const inner = (
                <>
                  <Avatar>{initials(r.name)}</Avatar>
                  <span className="min-w-0 flex-1">
                    <span className="strong block truncate">{r.name}</span>
                    <span className={r.failureReason ? "block text-body-small text-negative" : "block truncate text-body-small text-text-muted"}>
                      {r.failureReason ?? r.reference ?? "—"}
                    </span>
                  </span>
                  <span className="grid shrink-0 justify-items-end gap-0.5">
                    <Amount value={r.amount} />
                    <BatchRowChip status={r.status} />
                  </span>
                </>
              );
              const row = "flex min-h-16 items-center gap-3 px-4 py-3 md:px-6";
              return (
                <li key={r.id} className="border-t border-border">
                  {r.transactionId ? (
                    <Link href={href(`/transactions/${r.transactionId}`)} className={`${row} transition-colors duration-fast hover:bg-surface-sunken [li:last-child>&]:rounded-b-xl`}>
                      {inner}
                    </Link>
                  ) : (
                    <div className={row}>{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="grid gap-5 md:gap-6">
          <Card>
            <CardHeader title={t("summary")} />
            <KeyValues
              className="px-4 pb-5 md:px-6"
              items={[
                { label: t("paymentsCount"), value: b.count },
                ...b.totals.map((m) => ({ label: t("totalIn", { currency: m.asset }), value: format.money(m) })),
                { label: t("createdBy"), value: b.createdBy },
                { label: t("createdAt"), value: when(b.createdAt) },
              ]}
            />
          </Card>
          {b.approval && (
            <Card>
              <CardHeader title={t("approvals")} />
              <div className="grid gap-4 px-4 pb-5 md:px-6">
                <ApprovalSummary approval={b.approval} />
                {b.approval.canApprove && (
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
        </div>
      </div>

      <DecisionDialog
        decision={decision}
        onOpenChange={(open) => !open && setDecision(null)}
        subject={`${b.totals.map((m) => format.money(m)).join(" + ")} · ${b.name}`}
        onDecide={(d) => decide.mutateAsync({ id: b.id, decision: d })}
      />
    </>
  );
}
