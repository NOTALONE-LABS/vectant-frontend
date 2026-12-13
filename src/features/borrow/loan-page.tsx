"use client";

import { Check, Landmark, Layers, Percent, Plus, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { ErrorState, NotFoundState, RestrictedState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page";
import { Card, CardHeader, Chip, RowIcon, Skeleton } from "@/components/ui/primitives";
import { useAccess } from "@/lib/access";
import { ApiError } from "@/lib/api/client";
import { useFormat } from "@/lib/i18n/format";
import { usePercent } from "../earn/shared";
import { useLoan, type LoanEvent } from "./api";
import { HealthChip, HealthMeter } from "./health-meter";
import { AddCollateralFlow, RepayFlow } from "./loan-flows";

const EVENT_ICONS: Record<LoanEvent["kind"], LucideIcon> = { opened: Layers, collateral_added: Plus, repayment: Landmark, interest: Percent, closed: Check };

export function LoanPage({ loanId }: { loanId: string }) {
  const t = useTranslations("borrow");
  const format = useFormat();
  const pct = usePercent();
  const { can, isAvailable, ready } = useAccess();
  const { data: loan, error, refetch } = useLoan(loanId);
  const [flow, setFlow] = useState<"repay" | "collateral" | null>(null);

  if (ready && (!can("borrow.view") || !isAvailable("borrow"))) return <RestrictedState />;
  if (error instanceof ApiError && error.status === 404) return <NotFoundState />;
  const back = { href: "/borrow", label: t("title") };
  if (error) {
    return (
      <>
        <PageHeader title={t("title")} back={back} />
        <Card>
          <ErrorState error={error} onRetry={refetch} />
        </Card>
      </>
    );
  }
  if (!loan) {
    return (
      <div className="grid gap-6" aria-busy="true">
        <Skeleton className="h-10 w-[256px]" />
        <Skeleton className="h-[360px] !rounded-xl" />
      </div>
    );
  }

  const active = loan.status === "active";
  const manage = can("borrow.manage") && active;
  const worried = active && loan.health !== "healthy";
  const asset = loan.collateral.asset;

  return (
    <>
      <PageHeader
        title={t("loanName", { asset })}
        back={back}
        meta={active ? <HealthChip health={loan.health} ltv={loan.ltv} /> : <Chip>{t("repaid")}</Chip>}
        actions={
          manage && (
            <>
              {/* When the loan needs attention, adding collateral is the one primary action. */}
              <Button variant={worried ? "secondary" : "primary"} onClick={() => setFlow("repay")}>
                {t("repayAction")}
              </Button>
              <Button variant={worried ? "primary" : "secondary"} onClick={() => setFlow("collateral")}>
                {t("addCollateral")}
              </Button>
            </>
          )
        }
      />

      {worried && (
        <Alert tone={loan.health === "at_risk" ? "negative" : "warning"} title={t(loan.health === "at_risk" ? "atRiskTitle" : "cautionTitle", { ltv: pct.whole(loan.ltv), liquidation: pct.whole(loan.liquidationLtv) })}>
          {t("warningBody", { caution: pct.whole(loan.cautionLtv), price: format.money(loan.liquidationPrice), asset })}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <Card className="grid gap-6 p-4 md:p-6">
          <div className="grid gap-1">
            <span className="text-body-small text-text-muted">{t("outstanding")}</span>
            <Amount value={loan.outstanding} size="xl" />
            <span className="num text-body-small text-text-muted">
              {t("principalInterest", { principal: format.money(loan.principal), interest: format.money(loan.interest) })}
            </span>
          </div>
          {active && <HealthMeter ltv={loan.ltv} thresholds={loan} />}
          <KeyValues
            items={[
              { label: t("collateralLabel"), value: active ? `${format.money(loan.collateral.amount)} · ${format.money(loan.collateral.value)}` : t("released") },
              { label: t("priceLabel", { asset }), value: format.money(loan.collateral.price) },
              ...(active ? [{ label: t("liquidationPriceLabel"), value: t("liquidationPriceValue", { asset, price: format.money(loan.liquidationPrice) }) }] : []),
              { label: t("rate"), value: t("rateValue", { apr: pct.rate(loan.apr) }) },
              { label: t("interestLabel"), value: t("interestValue") },
              { label: t("opened"), value: format.day(loan.openedAt) },
              ...(loan.closedAt ? [{ label: t("closed"), value: format.day(loan.closedAt) }] : []),
              { label: t("lender"), value: loan.provider },
            ]}
          />
        </Card>

        <Card aria-labelledby="loan-history">
          <CardHeader title={t("history")} />
          <ul className="grid grid-cols-[minmax(0,1fr)] border-t border-border">
            {loan.events.map((e) => {
              const Icon = EVENT_ICONS[e.kind];
              return (
                <li key={e.id} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0 md:px-6">
                  <RowIcon tone={e.kind === "closed" ? "accent" : "neutral"}>
                    <Icon strokeWidth={1.5} />
                  </RowIcon>
                  <span className="min-w-0 flex-1">
                    <span className="strong block truncate">{t(`events.${e.kind}`)}</span>
                    <span className="block truncate text-body-small text-text-muted">{[e.by, format.day(e.at)].filter(Boolean).join(" · ")}</span>
                  </span>
                  {e.amount && <Amount value={e.amount} incoming={e.kind === "opened" || e.kind === "closed"} />}
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      {flow === "repay" && <RepayFlow loan={loan} sources={loan.repayFrom} open onOpenChange={(open) => !open && setFlow(null)} />}
      {flow === "collateral" && <AddCollateralFlow loan={loan} sources={loan.topUpFrom} open onOpenChange={(open) => !open && setFlow(null)} />}
    </>
  );
}
