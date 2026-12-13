"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { Avatar, Card, interactiveCard, Skeleton } from "@/components/ui/primitives";
import { Tabs, TabsContent, TabsList } from "@/components/ui/tabs";
import { useAccess } from "@/lib/access";
import { useLocalePath } from "@/lib/i18n/navigation";
import { cn, initials } from "@/lib/utils";
import { useCards } from "./api";
import { IssueCardFlow } from "./issue-card-flow";
import { PayCardFace } from "./pay-card";
import { Spend } from "./spend";
import type { PayCard } from "./types";

const grid = "grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]";
type Filter = "all" | "active" | "frozen";

export function CardsPage() {
  const t = useTranslations("cards");
  const { can } = useAccess();
  const cards = useCards();
  const [issuing, setIssuing] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const canIssue = can("cards.issue");

  const items = cards.data?.items ?? [];
  const groups: Record<Filter, PayCard[]> = {
    all: items,
    active: items.filter((c) => c.status === "active"),
    frozen: items.filter((c) => c.status === "frozen"),
  };

  return (
    <>
      <PageHeader
        title={t("title")}
        actions={
          canIssue && (
            <Button variant="primary" onClick={() => setIssuing(true)}>
              <Plus strokeWidth={1.5} />
              {t("issue")}
            </Button>
          )
        }
      />

      {cards.error ? (
        <Card>
          <ErrorState error={cards.error} onRetry={cards.refetch} />
        </Card>
      ) : !cards.data ? (
        <div className="grid gap-6" aria-busy="true">
          <Skeleton className="h-[104px] !rounded-xl" />
          <div className={grid}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-[340px] !rounded-xl" />
            ))}
          </div>
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            title={t("emptyTitle")}
            body={canIssue ? t("emptyBody") : t("emptyBodyHolder")}
            action={
              canIssue && (
                <Button variant="primary" onClick={() => setIssuing(true)}>
                  <Plus strokeWidth={1.5} />
                  {t("issue")}
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          <Card className="grid gap-5 p-5 sm:grid-cols-3 md:p-6">
            <Stat label={t("spentThisMonth")}>
              <Amount value={cards.data.summary.spent} size="md" />
            </Stat>
            <Stat label={t("activeCards")}>
              <span className="num text-numeric-md">
                {cards.data.summary.active} <span className="text-text-muted">{t("ofTotal", { total: cards.data.summary.total })}</span>
              </span>
            </Stat>
            {cards.data.summary.funding && (
              <Stat label={t("fundedFrom")}>
                <Amount value={cards.data.summary.funding} size="md" />
              </Stat>
            )}
          </Card>

          <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)} className="grid gap-5">
            <TabsList
              items={(["all", "active", "frozen"] as const).map((value) => ({ value, label: t(`tabs.${value}`), count: groups[value].length }))}
            />
            {(["all", "active", "frozen"] as const).map((value) => (
              <TabsContent key={value} value={value} className="outline-none">
                {groups[value].length ? (
                  <div className={grid}>
                    {groups[value].map((card) => (
                      <CardTile key={card.id} card={card} />
                    ))}
                  </div>
                ) : (
                  <Card>
                    <EmptyState title={t(value === "frozen" ? "noneFrozen" : "noneActive")} />
                  </Card>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </>
      )}

      {canIssue && <IssueCardFlow open={issuing} onOpenChange={setIssuing} />}
    </>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid content-start gap-1">
      <span className="text-body-small text-text-muted">{label}</span>
      {children}
    </div>
  );
}

function CardTile({ card }: { card: PayCard }) {
  const t = useTranslations("cards");
  const href = useLocalePath();
  return (
    <Link href={href(`/cards/${card.id}`)} className={cn(interactiveCard, "grid content-start gap-4 p-4")}>
      <PayCardFace holder={card.holder.name} type={card.type} last4={card.last4} expiry={card.expiry} frozen={card.status === "frozen"} flat />
      <span className="grid min-w-0 gap-4 px-1 pb-1">
        <span className="flex min-w-0 items-center gap-3">
          <Avatar>{initials(card.holder.name)}</Avatar>
          <span className="min-w-0">
            <span className="strong block truncate">{card.holder.name}</span>
            <span className="num block truncate text-body-small text-text-muted">
              {card.label} · {t(card.type)} · •••• {card.last4}
            </span>
          </span>
        </span>
        <Spend spent={card.spent} limit={card.monthlyLimit} />
      </span>
    </Link>
  );
}
