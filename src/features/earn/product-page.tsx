"use client";

import { Clock } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { ErrorState, NotFoundState, RestrictedState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page";
import { Card, CardHeader, Chip, Skeleton } from "@/components/ui/primitives";
import { useAccess } from "@/lib/access";
import { ApiError } from "@/lib/api/client";
import { useFormat } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";
import { useEarnProduct, type ProductDetail } from "./api";
import { DepositFlow } from "./deposit-flow";
import { RedeemFlow } from "./redeem-flow";
import { RateTypeChip, RiskChip, usePercent, useNotice, useTerm } from "./shared";

export function ProductPage({ productId }: { productId: string }) {
  const t = useTranslations("earn");
  const format = useFormat();
  const pct = usePercent();
  const term = useTerm();
  const notice = useNotice();
  const { can, isAvailable, ready } = useAccess();
  const { data: p, error, refetch } = useEarnProduct(productId);
  const [flow, setFlow] = useState<"deposit" | "redeem" | null>(null);
  const manage = can("earn.manage");

  if (ready && (!can("earn.view") || !isAvailable("earn"))) return <RestrictedState />;
  if (error instanceof ApiError && error.status === 404) return <NotFoundState />;
  const back = { href: "/earn", label: t("title") };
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
  if (!p) {
    return (
      <div className="grid gap-6" aria-busy="true">
        <Skeleton className="h-10 w-[256px]" />
        <Skeleton className="h-[320px] !rounded-xl" />
      </div>
    );
  }

  const pos = p.position;
  const canDeposit = manage && p.sources.length > 0;

  return (
    <>
      <PageHeader
        title={p.name}
        back={back}
        meta={<RiskChip risk={p.risk} />}
        actions={
          canDeposit && (
            <Button variant="primary" onClick={() => setFlow("deposit")}>
              {t("depositAction")}
            </Button>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
          <Card className="grid gap-5 p-4 md:p-6">
            <div className="grid gap-1">
              <span className="text-body-small text-text-muted">{t("indicativeRate")}</span>
              <span className="flex flex-wrap items-center gap-3">
                <span className="num text-numeric-lg">{pct.rate(p.rate)}</span>
                <RateTypeChip type={p.rateType} />
              </span>
              <span className="text-body-small text-text-muted">{p.rateType === "fixed" ? t("fixedNote") : t("variableNote")}</span>
            </div>
            <RateChart product={p} />
          </Card>

          <Card>
            <CardHeader title={t("howTitle")} />
            <p className="max-w-[68ch] px-4 pb-5 md:px-6">{p.how}</p>
          </Card>

          <Card>
            <CardHeader title={t("termsTitle")} />
            <KeyValues
              className="px-4 pb-6 md:px-6"
              items={[
                { label: t("asset"), value: p.asset },
                { label: t("rate"), value: `${pct.rate(p.rate)} · ${t(p.rateType)}` },
                { label: t("term"), value: term(p) },
                { label: t("payout"), value: t(`payouts.${p.payout}`) },
                { label: t("minimumLabel"), value: format.money(p.minimum) },
                { label: t("withdrawal"), value: p.termDays ? t("atMaturity") : notice(p) },
                { label: t("fees"), value: p.fee },
                { label: t("provider"), value: p.provider },
              ]}
            />
            <p className="border-t border-border px-4 py-4 text-body-small text-text-muted md:px-6">{p.withdrawal}</p>
          </Card>

          <Alert tone="warning" title={t("riskTitle")}>
            {p.riskNote}
          </Alert>
        </div>

        <Card aria-label={t("yourPosition")} className="grid gap-4 p-4 md:p-6">
          <h2 className="text-h3">{t("yourPosition")}</h2>
          {pos ? (
            <>
              <div className="grid gap-1">
                <span className="text-body-small text-text-muted">{t("value")}</span>
                <Amount value={pos.value} size="md" />
              </div>
              <KeyValues
                items={[
                  { label: t("deposited"), value: format.money(pos.principal) },
                  { label: t("earnedSoFar"), value: <Amount value={pos.earned} incoming /> },
                  { label: t("since"), value: format.day(pos.openedAt) },
                  pos.maturesAt
                    ? { label: t("matures"), value: format.day(pos.maturesAt) }
                    : { label: t("nextPayoutLabel"), value: pos.nextPayout ? format.day(pos.nextPayout) : "—" },
                ]}
              />
              {pos.redeeming.map((r, i) => (
                <Chip key={i} variant="info" icon={<Clock strokeWidth={1.5} />}>
                  {t("redeemingChip", { amount: format.money(r.amount), date: format.day(r.availableAt) })}
                </Chip>
              ))}
              {manage &&
                (pos.redeemable ? (
                  <Button onClick={() => setFlow("redeem")}>{t("redeem")}</Button>
                ) : (
                  <p className="text-body-small text-text-muted">{t("lockedUntil", { date: pos.maturesAt ? format.day(pos.maturesAt) : "" })}</p>
                ))}
            </>
          ) : (
            <p className="text-body-small text-text-muted">{canDeposit ? t("noPosition") : p.sources.length ? t("noPositionView") : t("noSource", { asset: p.asset })}</p>
          )}
        </Card>
      </div>

      {flow === "deposit" && <DepositFlow product={p} open onOpenChange={(open) => !open && setFlow(null)} />}
      {flow === "redeem" && pos && <RedeemFlow position={pos} open onOpenChange={(open) => !open && setFlow(null)} />}
    </>
  );
}

/** Twelve months of the rate. A plain line: the point is the trend, not precise readings. */
function RateChart({ product: p }: { product: ProductDetail }) {
  const t = useTranslations("earn");
  const format = useFormat();
  const pct = usePercent();
  const points = p.rateHistory.map((x) => Number(x.rate));
  const lo = Math.min(...points);
  const hi = Math.max(...points);
  const W = 600;
  const H = 140;
  const PAD = 10;
  const x = (i: number) => (i / (points.length - 1)) * W;
  // The highest rate sits on the top guide, the lowest on the bottom one; a flat rate runs through the middle.
  const y = (v: number) => (hi === lo ? H / 2 : PAD + ((hi - v) / (hi - lo)) * (H - 2 * PAD));
  const line = points.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const first = p.rateHistory[0];
  const last = p.rateHistory[p.rateHistory.length - 1];

  return (
    <figure className="grid gap-2">
      <figcaption className="text-body-small text-text-muted">{t("rateHistory")}</figcaption>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="h-[140px] w-full overflow-visible"
          role="img"
          aria-label={t("rateHistoryLabel", { from: pct.rate(first.rate), to: pct.rate(last.rate), start: format.month(first.at), end: format.month(last.at) })}
        >
          {[y(hi), y(lo)].map((gy, i) => (
            <line key={i} x1="0" x2={W} y1={gy} y2={gy} stroke="var(--color-border)" strokeDasharray="3 5" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          ))}
          <path d={`${line} L${W} ${H} L0 ${H} Z`} fill="var(--color-accent-subtle)" />
          <path d={line} fill="none" stroke="var(--color-accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </svg>
        <div className={cn("num flex flex-col text-caption text-text-muted", hi === lo ? "justify-center" : "justify-between")} aria-hidden="true">
          <span>{pct.rate(hi)}</span>
          {hi !== lo && <span>{pct.rate(lo)}</span>}
        </div>
      </div>
      <div className="num flex justify-between pe-12 text-caption text-text-muted" aria-hidden="true">
        <span>{format.month(first.at)}</span>
        <span>{format.month(last.at)}</span>
      </div>
    </figure>
  );
}
