"use client";

import { ArrowDownLeft, ArrowLeftRight, Download, Send, Share2 } from "lucide-react";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { DetailRows } from "@/components/shared/copy";
import { ErrorState, NotFoundState } from "@/components/shared/states";
import { Button, IconButton } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page";
import { Card, CardHeader, Chip, CodeMark, Skeleton } from "@/components/ui/primitives";
import { Tabs, TabsContent, TabsList } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { openMoveFlow } from "@/features/move/store";
import { useAccess } from "@/lib/access";
import { ApiError } from "@/lib/api/client";
import { useCashAccount } from "@/lib/api/queries";
import { intlLocale, type Locale } from "@/lib/i18n/config";
import type { CashAccount } from "@/lib/api/types";
import { AccountActivity } from "./account-activity";
import { downloadStatement, useStatements } from "./api";

export function CashAccountPage() {
  const t = useTranslations("accounts");
  const { id } = useParams<{ id: string }>();
  const { can } = useAccess();
  const { data: account, error, refetch } = useCashAccount(id);
  const back = { href: "/accounts", label: t("title") };

  if (error) {
    return (
      <>
        <PageHeader title="" back={back} />
        <Card>{error instanceof ApiError && error.status === 404 ? <NotFoundState /> : <ErrorState error={error} onRetry={refetch} />}</Card>
      </>
    );
  }
  if (!account) return <DetailSkeleton />;

  const pending = account.status === "pending";
  const moves = can("payments.initiate") && !pending;

  return (
    <>
      <PageHeader
        title={account.name}
        back={back}
        meta={pending ? <Chip variant="info">{t("pending")}</Chip> : undefined}
      />

      <Card className="grid gap-5 p-5 md:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <CodeMark code={account.jurisdiction.code} />
          <span className="text-body-small text-text-muted">
            {account.currency} · {account.jurisdiction.name}
          </span>
        </div>
        <div className="grid gap-1">
          <span className="text-body-small text-text-muted">{t("balance")}</span>
          <Amount value={account.balance} size="xl" />
        </div>
        {!pending && (
          <div className="flex flex-wrap gap-2">
            {moves && (
              <Button variant="primary" onClick={() => openMoveFlow({ kind: "send", fromHoldingId: account.id })}>
                <Send strokeWidth={1.5} />
                {t("send")}
              </Button>
            )}
            {moves && (
              <Button onClick={() => openMoveFlow({ kind: "transfer", fromHoldingId: account.id })}>
                <ArrowLeftRight strokeWidth={1.5} />
                {t("transfer")}
              </Button>
            )}
            <Button onClick={() => openMoveFlow({ kind: "receive", holdingId: account.id })}>
              <ArrowDownLeft strokeWidth={1.5} />
              {t("receive")}
            </Button>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <AccountDetails account={account} />
        <Statements accountId={account.id} />
      </div>

      <AccountActivity accountId={account.id} />
    </>
  );
}

function AccountDetails({ account }: { account: CashAccount }) {
  const t = useTranslations("accounts");
  const pending = account.status === "pending";

  const share = async () => {
    const text = [account.name, ...account.rails.flatMap((r) => [`\n${r.name}`, ...r.details.map((d) => `${d.label}: ${d.value}`)])].join("\n");
    if (navigator.share) {
      await navigator.share({ title: account.name, text }).catch(() => {});
      return;
    }
    await navigator.clipboard?.writeText(text).catch(() => {});
    toast(t("shared"));
  };

  return (
    <Card className="content-start">
      <CardHeader title={t("details")}>
        {!pending && (
          <Button size="sm" variant="ghost" onClick={share}>
            <Share2 strokeWidth={1.5} />
            {t("share")}
          </Button>
        )}
      </CardHeader>
      <div className="grid gap-3 px-4 pb-4 md:px-6 md:pb-6">
        {pending ? (
          <Alert tone="info" title={t("pendingTitle")}>
            {t("pendingBody")}
          </Alert>
        ) : (
          <p className="text-body-small text-text-muted">{t("detailsHint")}</p>
        )}
        {account.rails.length > 1 ? (
          <Tabs defaultValue={account.rails[0].name}>
            <TabsList items={account.rails.map((r) => ({ value: r.name, label: r.name }))} />
            {account.rails.map((r) => (
              <TabsContent key={r.name} value={r.name} className="pt-2">
                <DetailRows items={r.details.map((d) => ({ ...d, copy: d.copy && !pending }))} />
              </TabsContent>
            ))}
          </Tabs>
        ) : (
          account.rails.map((r) => (
            <div key={r.name} className="grid gap-1">
              <h3 className="strong">{r.name}</h3>
              <DetailRows items={r.details.map((d) => ({ ...d, copy: d.copy && !pending }))} />
            </div>
          ))
        )}
      </div>
    </Card>
  );
}

function Statements({ accountId }: { accountId: string }) {
  const t = useTranslations("accounts");
  const locale = useLocale();
  const { data, error, refetch } = useStatements(accountId);

  const monthLabel = (month: string) => new Intl.DateTimeFormat(intlLocale[locale as Locale], { month: "long", year: "numeric" }).format(new Date(`${month}-01T12:00:00`));

  return (
    <Card className="content-start">
      <CardHeader title={t("statements")} />
      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data ? (
        <div className="grid gap-2 px-4 pb-4 md:px-6" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <p className="px-4 pb-6 text-body-small text-text-muted md:px-6">{t("noStatements")}</p>
      ) : (
        <ul className="pb-2">
          {data.items.map((s) => (
            <li key={s.id} className="flex min-h-[52px] items-center gap-3 border-t border-border px-4 first:border-t-0 md:px-6">
              <span className="min-w-0 flex-1">{monthLabel(s.month)}</span>
              <span className="text-caption text-text-muted">CSV</span>
              <IconButton
                aria-label={t("download", { month: monthLabel(s.month) })}
                onClick={() => downloadStatement(accountId, s.month, locale).catch(() => toast(t("downloadFailed")))}
              >
                <Download strokeWidth={1.5} />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function DetailSkeleton() {
  return (
    <div className="grid gap-5 md:gap-6" aria-busy="true">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-[280px] max-w-full" />
      <Skeleton className="h-[180px] w-full !rounded-xl" />
      <Skeleton className="h-[280px] w-full !rounded-xl" />
    </div>
  );
}
