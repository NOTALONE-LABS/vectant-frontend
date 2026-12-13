"use client";

import { ArrowUpRight, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { DetailRows } from "@/components/shared/copy";
import { ErrorState, NotFoundState } from "@/components/shared/states";
import { TransactionRow } from "@/components/shared/transaction-row";
import { Button } from "@/components/ui/button";
import { KeyValues } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page";
import { Card, CardHeader, Chip, CodeMark, Skeleton } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { openMoveFlow } from "@/features/move/store";
import { useAccess } from "@/lib/access";
import { ApiError } from "@/lib/api/client";
import { useErrorMessage } from "@/lib/api/errors";
import { useDeleteRecipient, useRecipient, useTransactionList } from "@/lib/api/queries";
import type { Recipient } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { ConfirmDialog, ListSkeleton } from "./shared";

export function RecipientPage({ id }: { id: string }) {
  const t = useTranslations("payments.recipients");
  const { data, error, refetch } = useRecipient(id);

  if (error) {
    return (
      <>
        <PageHeader title={t("detailTitle")} back={{ href: "/payments/recipients", label: t("back") }} />
        <Card>{error instanceof ApiError && error.status === 404 ? <NotFoundState /> : <ErrorState error={error} onRetry={refetch} />}</Card>
      </>
    );
  }
  if (!data) {
    return (
      <div aria-busy="true" className="grid gap-5">
        <Skeleton className="h-8 w-[240px]" />
        <Skeleton className="h-[240px] !rounded-xl" />
      </div>
    );
  }
  return <Detail recipient={data} />;
}

function Detail({ recipient: r }: { recipient: Recipient }) {
  const t = useTranslations("payments.recipients");
  const format = useFormat();
  const href = useLocalePath();
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const { can } = useAccess();
  const history = useTransactionList({ recipientId: r.id, limit: 20 });
  const remove = useDeleteRecipient();
  const [deleting, setDeleting] = useState(false);
  const region = new Intl.DisplayNames([format.locale], { type: "region" });

  const doDelete = () =>
    remove.mutate(r.id, {
      onSuccess: () => {
        toast(t("deleted", { name: r.name }));
        router.push(href("/payments/recipients"));
      },
    });

  return (
    <>
      <PageHeader
        title={r.name}
        back={{ href: "/payments/recipients", label: t("back") }}
        meta={r.relationship && <Chip>{t(`relationship.${r.relationship}`)}</Chip>}
        actions={
          can("payments.initiate") && (
            <>
              <Button variant="ghost" onClick={() => setDeleting(true)}>
                <Trash2 strokeWidth={1.5} />
                {t("delete")}
              </Button>
              <Button variant="primary" onClick={() => openMoveFlow({ kind: "send", recipientId: r.id })}>
                <ArrowUpRight strokeWidth={1.5} />
                {t("send")}
              </Button>
            </>
          )
        }
      />

      <div className="grid items-start gap-5 md:gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="grid gap-5 md:gap-6">
          <Card>
            <CardHeader title={t("details")} />
            <KeyValues
              className="px-4 pb-5 md:px-6"
              items={[
                { label: t("type"), value: t(r.type === "business" ? "business" : "individual") },
                { label: t("country"), value: region.of(r.country) ?? r.country },
                ...(r.email ? [{ label: t("email"), value: r.email }] : []),
                { label: t("lastPaidLabel"), value: r.lastPaidAt ? format.day(r.lastPaidAt) : t("neverPaid") },
                { label: t("verified"), value: r.verified ? t("verifiedYes") : t("verifiedNo") },
              ]}
            />
          </Card>
          <Card>
            <CardHeader title={t("methods")} />
            <ul className="grid gap-4 px-4 pb-5 md:px-6">
              {r.methods.map((m) => (
                <li key={m.id} className="grid gap-2 rounded-lg border border-border p-3">
                  <div className="flex items-center gap-3">
                    <CodeMark code={m.currency} size="sm" />
                    <span className="strong min-w-0 flex-1 truncate">{m.label}</span>
                    {m.chain && <Chip>{m.chain}</Chip>}
                  </div>
                  <DetailRows items={m.details} />
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card>
          <CardHeader title={t("history")} />
          {history.error ? (
            <ErrorState error={history.error} onRetry={history.refetch} />
          ) : !history.data ? (
            <ListSkeleton rows={3} />
          ) : history.data.items.length === 0 ? (
            <p className="px-4 pb-6 text-body-small text-text-muted md:px-6">{t("noHistory")}</p>
          ) : (
            <ul>
              {history.data.items.map((tx) => (
                <li key={tx.id} className="border-t border-border">
                  <TransactionRow tx={tx} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={t("deleteTitle")}
        body={t("deleteBody", { name: r.name })}
        confirm={t("delete")}
        onConfirm={doDelete}
        busy={remove.isPending}
        error={remove.error ? errorMessage(remove.error) : undefined}
      />
    </>
  );
}
