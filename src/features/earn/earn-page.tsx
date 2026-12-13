"use client";

import { ArrowUpRight, Clock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { ErrorState, RestrictedState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/controls";
import { Alert } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page";
import { Card, CardHeader, Chip, CodeMark, interactiveCard, Skeleton } from "@/components/ui/primitives";
import { useAccess } from "@/lib/access";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import { useEarnProducts, usePositions, type EarnProduct, type Position } from "./api";
import { RedeemFlow } from "./redeem-flow";
import { RateTypeChip, RiskChip, usePercent, useTerm } from "./shared";

type Filter = "all" | "cash" | "crypto";

export function EarnPage() {
  const t = useTranslations("earn");
  const { can, isAvailable, ready } = useAccess();
  const products = useEarnProducts();
  const positions = usePositions();
  const [filter, setFilter] = useState<Filter>("all");
  const [redeeming, setRedeeming] = useState<Position | null>(null);

  if (ready && (!can("earn.view") || !isAvailable("earn"))) return <RestrictedState />;

  const shown = products.data?.items.filter((p) => filter === "all" || p.kind === filter);
  const held = positions.data?.items ?? [];

  return (
    <>
      <PageHeader title={t("title")} />
      <p className="-mt-4 max-w-[64ch] text-text-muted">{t("intro")}</p>

      {positions.error ? (
        <Card>
          <ErrorState error={positions.error} onRetry={positions.refetch} />
        </Card>
      ) : !positions.data ? (
        <Skeleton className="h-[220px] !rounded-xl" />
      ) : (
        held.length > 0 && (
          <Card aria-label={t("positions")}>
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 px-4 pt-5 md:grid-cols-3 md:px-6">
              <Stat label={t("invested")}>
                <Amount value={positions.data.total} size="md" />
              </Stat>
              <Stat label={t("earnedSoFar")}>
                <Amount value={positions.data.earned} size="md" incoming />
              </Stat>
              <Stat label={t("positionCount")}>
                <span className="num text-[17px] font-[var(--text-numeric-md-weight)] md:text-numeric-md">{held.length}</span>
              </Stat>
            </div>
            <CardHeader title={t("positions")} />
            <ul className="grid grid-cols-[minmax(0,1fr)] border-t border-border">
              {held.map((p) => (
                <PositionRow key={p.id} position={p} onRedeem={can("earn.manage") ? () => setRedeeming(p) : undefined} />
              ))}
            </ul>
          </Card>
        )
      )}

      <section className="grid grid-cols-[minmax(0,1fr)] gap-4" aria-labelledby="earn-products">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="earn-products" className="text-h3">
            {t("products")}
          </h2>
          <Segmented
            label={t("filter")}
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: t("filterAll") },
              { value: "cash", label: t("filterCash") },
              { value: "crypto", label: t("filterCrypto") },
            ]}
          />
        </div>
        {products.error ? (
          <Card>
            <ErrorState error={products.error} onRetry={products.refetch} />
          </Card>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4" aria-busy={!shown}>
            {shown ? shown.map((p) => <ProductCard key={p.id} product={p} />) : [0, 1, 2].map((i) => <Skeleton key={i} className="h-[196px] !rounded-xl" />)}
          </div>
        )}
      </section>

      <Alert title={t("disclosureTitle")}>{t("disclosureBody")}</Alert>

      {redeeming && <RedeemFlow position={redeeming} open onOpenChange={(open) => !open && setRedeeming(null)} />}
    </>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1">
      <span className="text-body-small text-text-muted">{label}</span>
      {children}
    </div>
  );
}

function PositionRow({ position: p, onRedeem }: { position: Position; onRedeem?: () => void }) {
  const t = useTranslations("earn");
  const format = useFormat();
  const href = useLocalePath();
  const locked = !p.redeemable && p.maturesAt;
  const when = p.maturesAt ? t("maturesOn", { date: format.day(p.maturesAt) }) : p.nextPayout ? t("nextPayout", { date: format.day(p.nextPayout) }) : undefined;

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-4 py-3 last:border-b-0 md:px-6">
      <CodeMark code={p.product.asset} />
      <div className="min-w-0 flex-1">
        <Link href={href(`/earn/${p.product.id}`)} className="strong block truncate hover:underline">
          {p.product.name}
        </Link>
        <p className="truncate text-body-small text-text-muted">
          {p.product.provider}
          {when && ` · ${when}`}
        </p>
        {p.redeeming.map((r, i) => (
          <p key={i} className="mt-1">
            <Chip variant="info" icon={<Clock strokeWidth={1.5} />}>
              {t("redeemingChip", { amount: format.money(r.amount), date: format.day(r.availableAt) })}
            </Chip>
          </p>
        ))}
      </div>
      <div className="grid justify-items-end text-end">
        <Amount value={p.value} />
        <span className="text-body-small">
          <Amount value={p.earned} incoming className="font-normal" /> <span className="text-text-muted">{t("earnedShort")}</span>
        </span>
      </div>
      {onRedeem &&
        (locked ? (
          <Chip>{t("locked")}</Chip>
        ) : (
          <Button size="sm" onClick={onRedeem}>
            {t("redeem")}
          </Button>
        ))}
    </li>
  );
}

function ProductCard({ product: p }: { product: EarnProduct }) {
  const t = useTranslations("earn");
  const pct = usePercent();
  const term = useTerm();
  const href = useLocalePath();
  return (
    <Link href={href(`/earn/${p.id}`)} className={cn(interactiveCard, "grid content-start gap-4 p-5")}>
      <span className="flex items-start gap-3">
        <CodeMark code={p.asset} />
        <span className="min-w-0 flex-1">
          <span className="strong block truncate">{p.name}</span>
          <span className="block truncate text-body-small text-text-muted">{p.provider}</span>
        </span>
        <ArrowUpRight className="size-4 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <span className="grid gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="num text-numeric-md">{pct.rate(p.rate)}</span>
          <RateTypeChip type={p.rateType} />
        </span>
        <span className="text-body-small text-text-muted">{t("indicativeAYear")}</span>
      </span>
      <span className="flex flex-wrap items-center gap-2 text-body-small text-text-muted">
        <RiskChip risk={p.risk} />
        <span>{term(p)}</span>
        {p.held && <Chip variant="accent">{t("youHoldThis")}</Chip>}
      </span>
    </Link>
  );
}
