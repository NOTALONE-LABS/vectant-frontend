"use client";

import { ChevronRight, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/controls";
import { inputClass } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/page";
import { Avatar, Card, Chip } from "@/components/ui/primitives";
import { openMoveFlow } from "@/features/move/store";
import { useAccess } from "@/lib/access";
import { useRecipients } from "@/lib/api/queries";
import type { Recipient } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { cn, initials } from "@/lib/utils";
import { ListSkeleton } from "./shared";

type Filter = "all" | Recipient["type"];

export function RecipientsPage() {
  const t = useTranslations("payments.recipients");
  const href = useLocalePath();
  const format = useFormat();
  const { can } = useAccess();
  const { data, error, refetch } = useRecipients();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const q = search.trim().toLowerCase();
  const items = (data?.items ?? []).filter(
    (r) =>
      (filter === "all" || r.type === filter) &&
      (!q || [r.name, r.email, ...r.methods.map((m) => m.label)].join(" ").toLowerCase().includes(q)),
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1 basis-[240px]">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("search")}
            className={cn(inputClass, "h-[36px] border-border ps-[36px] text-body-small")}
          />
        </div>
        <Segmented<Filter>
          label={t("filter")}
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: t("all") },
            { value: "business", label: t("businesses") },
            { value: "individual", label: t("people") },
          ]}
        />
        {can("payments.initiate") && (
          <Button size="sm" className="ms-auto" onClick={() => openMoveFlow({ kind: "addRecipient" })}>
            <Plus strokeWidth={1.5} />
            {t("add")}
          </Button>
        )}
      </div>

      <Card aria-label={t("listLabel")}>
        {error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : !data ? (
          <ListSkeleton />
        ) : data.items.length === 0 ? (
          <EmptyState
            title={t("emptyTitle")}
            body={t("emptyBody")}
            action={can("payments.initiate") && <Button variant="primary" onClick={() => openMoveFlow({ kind: "addRecipient" })}>{t("add")}</Button>}
          />
        ) : items.length === 0 ? (
          <p className="px-6 py-10 text-center text-body-small text-text-muted">{t("noMatch")}</p>
        ) : (
          <ul>
            {items.map((r) => (
              <li key={r.id} className="border-t border-border first:border-t-0">
                <Link
                  href={href(`/payments/recipients/${r.id}`)}
                  className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors duration-fast hover:bg-surface-sunken md:px-6 [li:first-child>&]:rounded-t-xl [li:last-child>&]:rounded-b-xl"
                >
                  <Avatar>{initials(r.name)}</Avatar>
                  <span className="min-w-0 flex-1">
                    <span className="strong block truncate">{r.name}</span>
                    <span className="block truncate text-body-small text-text-muted">
                      {[r.methods[0]?.label, r.methods.length > 1 && t("moreMethods", { count: r.methods.length - 1 })].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="hidden w-[160px] shrink-0 text-body-small text-text-muted md:block">
                    {r.lastPaidAt ? t("lastPaid", { date: format.day(r.lastPaidAt) }) : t("neverPaid")}
                  </span>
                  {r.relationship && (
                    <span className="hidden sm:inline-flex">
                      <Chip>{t(`relationship.${r.relationship}`)}</Chip>
                    </span>
                  )}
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
