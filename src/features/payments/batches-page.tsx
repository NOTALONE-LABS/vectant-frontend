"use client";

import { ChevronRight, Layers, Plus } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "use-intl";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/page";
import { Card, RowIcon } from "@/components/ui/primitives";
import { useAccess } from "@/lib/access";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { useBatches } from "./api";
import { BatchStatusChip, ListSkeleton } from "./shared";

export function BatchesPage() {
  const t = useTranslations("payments.batch");
  const href = useLocalePath();
  const format = useFormat();
  const { can } = useAccess();
  const { data, error, refetch } = useBatches();
  const manage = can("payments.initiate");

  const newButton = (variant: "secondary" | "primary", size: "sm" | "md") => (
    <Button asChild size={size} variant={variant}>
      <Link href={href("/payments/batch/new")}>
        <Plus strokeWidth={1.5} />
        {t("new")}
      </Link>
    </Button>
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[60ch] text-body-small text-text-muted">{t("intro")}</p>
        {manage && newButton("secondary", "sm")}
      </div>

      <Card aria-label={t("listLabel")}>
        {error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : !data ? (
          <ListSkeleton rows={2} />
        ) : data.items.length === 0 ? (
          <EmptyState title={t("emptyTitle")} body={t("emptyBody")} action={manage && newButton("primary", "md")} />
        ) : (
          <ul>
            {data.items.map((b) => (
              <li key={b.id} className="border-t border-border first:border-t-0">
                <Link
                  href={href(`/payments/batch/${b.id}`)}
                  className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors duration-fast hover:bg-surface-sunken md:px-6 [li:first-child>&]:rounded-t-xl [li:last-child>&]:rounded-b-xl"
                >
                  <RowIcon>
                    <Layers strokeWidth={1.5} />
                  </RowIcon>
                  <span className="min-w-0 flex-1">
                    <span className="strong block truncate">{b.name}</span>
                    <span className="block truncate text-body-small text-text-muted">
                      {[t("count", { count: b.count }), b.createdBy, format.when(b.createdAt)].join(" · ")}
                    </span>
                  </span>
                  <span className="grid shrink-0 justify-items-end gap-0.5">
                    <span className="num strong">{b.totals.map((m) => format.money(m)).join(" + ")}</span>
                    <BatchStatusChip status={b.status} />
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
