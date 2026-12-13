"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { ErrorState, RestrictedState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { Card, CardHeader, Chip, CodeMark, Skeleton } from "@/components/ui/primitives";
import { useAccess } from "@/lib/access";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { isZero } from "@/lib/money";
import { holdingTitle, usePercent } from "../earn/shared";
import { useLoans, type Loan } from "./api";
import { HealthChip, HealthMeter } from "./health-meter";
import { NewLoanFlow } from "./new-loan-flow";

export function BorrowPage() {
  const t = useTranslations("borrow");
  const format = useFormat();
  const pct = usePercent();
  const { can, isAvailable, ready } = useAccess();
  const { data, error, refetch } = useLoans();
  const [newLoan, setNewLoan] = useState(false);

  if (ready && (!can("borrow.view") || !isAvailable("borrow"))) return <RestrictedState />;

  const canBorrow = can("borrow.manage") && Boolean(data?.collateral.some((c) => !isZero(c.maxBorrow)));
  const active = data?.items.filter((l) => l.status === "active") ?? [];
  const repaid = data?.items.filter((l) => l.status === "repaid") ?? [];
  const start = canBorrow && (
    <Button variant="primary" onClick={() => setNewLoan(true)}>
      {t("newLoan")}
    </Button>
  );

  return (
    <>
      <PageHeader title={t("title")} actions={start} />
      <p className="-mt-4 max-w-[64ch] text-text-muted">{t("intro")}</p>

      {error ? (
        <Card>
          <ErrorState error={error} onRetry={refetch} />
        </Card>
      ) : !data ? (
        <div className="grid gap-6" aria-busy="true">
          <Skeleton className="h-[96px] !rounded-xl" />
          <Skeleton className="h-[200px] !rounded-xl" />
        </div>
      ) : (
        <>
          <Card className="grid grid-cols-2 gap-x-6 gap-y-4 p-4 md:grid-cols-3 md:p-6">
            <Stat label={t("outstanding")}>
              <Amount value={data.outstanding} size="md" />
            </Stat>
            <Stat label={t("pledged")}>
              <Amount value={data.pledged} size="md" />
            </Stat>
            <Stat label={t("availableToBorrow")} hint={t("availableHint")}>
              <Amount value={data.availableToBorrow} size="md" />
            </Stat>
          </Card>

          <Card aria-labelledby="borrow-loans">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3 pt-5 md:px-6">
              <h2 id="borrow-loans" className="text-h3">
                {t("loans")}
              </h2>
            </div>
            {active.length === 0 ? (
              <EmptyState title={t("emptyTitle")} body={t("emptyBody")} action={start} className="border-t border-border" />
            ) : (
              <ul className="grid grid-cols-[minmax(0,1fr)] border-t border-border">
                {active.map((loan) => (
                  <LoanRow key={loan.id} loan={loan} />
                ))}
              </ul>
            )}
            {repaid.length > 0 && (
              <details className="group border-t border-border">
                <summary className="flex min-h-12 cursor-pointer items-center gap-2 px-4 text-body-small font-medium text-text-muted hover:text-text md:px-6">
                  <ChevronRight className="size-4 transition-transform duration-fast group-open:rotate-90" strokeWidth={1.5} aria-hidden="true" />
                  {t("repaidCount", { count: repaid.length })}
                </summary>
                <ul className="grid grid-cols-[minmax(0,1fr)] border-t border-border">
                  {repaid.map((loan) => (
                    <LoanRow key={loan.id} loan={loan} />
                  ))}
                </ul>
              </details>
            )}
          </Card>

          <Card aria-labelledby="borrow-collateral">
            <CardHeader title={t("collateralTitle")} />
            <p className="-mt-2 px-4 pb-3 text-body-small text-text-muted md:px-6" id="borrow-collateral">
              {t("collateralBody")}
            </p>
            <ul className="grid grid-cols-[minmax(0,1fr)] border-t border-border">
              {data.collateral.map((c) => (
                <li key={c.holding.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-border px-4 py-3 last:border-b-0 md:px-6">
                  <CodeMark code={c.asset} />
                  <div className="min-w-0 flex-1">
                    <p className="strong truncate">{t("collateralName", { asset: c.asset })}</p>
                    <p className="num truncate text-body-small text-text-muted">
                      {t("inWallet", { amount: format.money(c.holding.balance), wallet: holdingTitle(c.holding) })}
                    </p>
                  </div>
                  <div className="grid justify-items-end text-end text-body-small">
                    <span className="num">{t("upTo", { amount: format.money(c.maxBorrow) })}</span>
                    <span className="num text-text-muted">{t("termsLine", { ltv: pct.whole(c.maxLtv), apr: pct.rate(c.apr) })}</span>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Alert tone="warning" title={t("disclosureTitle")}>
            {t("disclosureBody")}
          </Alert>
        </>
      )}

      {newLoan && data && <NewLoanFlow overview={data} open onOpenChange={setNewLoan} />}
    </>
  );
}

function Stat({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid content-start gap-1">
      <span className="text-body-small text-text-muted">{label}</span>
      {children}
      {hint && <span className="text-caption text-text-muted">{hint}</span>}
    </div>
  );
}

function LoanRow({ loan }: { loan: Loan }) {
  const t = useTranslations("borrow");
  const format = useFormat();
  const pct = usePercent();
  const href = useLocalePath();
  const repaid = loan.status === "repaid";
  return (
    <li className="border-b border-border last:border-b-0">
      <Link href={href(`/borrow/${loan.id}`)} className="grid gap-3 px-4 py-4 transition-colors duration-fast hover:bg-surface-sunken md:px-6">
        <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <CodeMark code={loan.collateral.asset} />
          <span className="min-w-0 flex-1">
            <span className="strong block truncate">{t("loanName", { asset: loan.collateral.asset })}</span>
            <span className="num block truncate text-body-small text-text-muted">
              {repaid
                ? t("repaidOn", { date: format.day(loan.closedAt ?? loan.openedAt) })
                : t("loanLine", { amount: format.money(loan.collateral.amount), apr: pct.rate(loan.apr) })}
            </span>
          </span>
          <span className="grid justify-items-end gap-1 text-end">
            <Amount value={loan.outstanding} />
            {repaid ? <Chip>{t("repaid")}</Chip> : <HealthChip health={loan.health} ltv={loan.ltv} />}
          </span>
        </span>
        {!repaid && <HealthMeter ltv={loan.ltv} thresholds={loan} compact />}
      </Link>
    </li>
  );
}
