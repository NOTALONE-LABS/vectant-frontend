"use client";

import { Download } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { useTranslations } from "use-intl";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { FilterSelect, TextField } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/page";
import { Avatar, Card, Chip, Skeleton } from "@/components/ui/primitives";
import { useMembers } from "@/lib/api/queries";
import { useFormat } from "@/lib/i18n/format";
import { initials } from "@/lib/utils";
import { useAudit } from "./api";
import { AREAS, type AuditEntry } from "./model";

const AUDIT_AREAS = [...AREAS, "security"] as const;

/** Who did what, when and from where. Filter by person, area or text; export what you see. */
export function AuditPage() {
  const t = useTranslations("team");
  const tc = useTranslations("common");
  const format = useFormat();
  const members = useMembers();
  const [q, setQ] = useState("");
  const [actor, setActor] = useState("");
  const [area, setArea] = useState("");
  const deferredQ = useDeferredValue(q);
  const { data, error, refetch } = useAudit({ q: deferredQ, actor, area });

  const dateTime = new Intl.DateTimeFormat(format.locale, { dateStyle: "medium", timeStyle: "short", hour12: false });
  const describe = (e: AuditEntry) => t(`audit.actions.${e.action}`);

  const exportCsv = () => {
    if (!data) return;
    const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = [
      [t("audit.when"), t("audit.who"), t("audit.what"), t("audit.detail"), t("audit.area"), t("audit.device"), "IP"],
      ...data.items.map((e) => [new Date(e.at).toISOString(), e.actor.name, describe(e), e.target, t(`areas.${e.area}`), e.device, e.ip]),
    ];
    const blob = new Blob(["﻿" + rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: `vectant-audit-${new Date().toISOString().slice(0, 10)}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <TextField
          label={tc("search")}
          placeholder={t("audit.search")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-[200px] flex-1 md:max-w-[320px] [&>label]:sr-only"
        />
        <FilterSelect
          label={t("audit.who")}
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          options={[{ value: "", label: t("audit.everyone") }, ...(members.data?.items ?? []).map((m) => ({ value: m.id, label: m.name }))]}
        />
        <FilterSelect
          label={t("audit.area")}
          value={area}
          onChange={(e) => setArea(e.target.value)}
          options={[{ value: "", label: t("audit.allAreas") }, ...AUDIT_AREAS.map((a) => ({ value: a, label: t(`areas.${a}`) }))]}
        />
        <Button className="ms-auto" onClick={exportCsv} disabled={!data?.items.length}>
          <Download strokeWidth={1.5} />
          {t("audit.export")}
        </Button>
      </div>

      <Card>
        {error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : !data ? (
          <div aria-busy="true">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-3 border-t border-border px-4 py-4 first:border-t-0 md:px-6">
                <Skeleton className="size-8 !rounded-full" />
                <Skeleton className="h-4 w-[320px] max-w-full" />
              </div>
            ))}
          </div>
        ) : data.items.length === 0 ? (
          <EmptyState title={tc("noResults")} />
        ) : (
          <>
            <div className="hidden grid-cols-[168px_minmax(0,1fr)_120px_minmax(0,220px)] gap-4 border-b border-border px-6 py-[10px] text-caption text-text-muted lg:grid" aria-hidden="true">
              <span>{t("audit.when")}</span>
              <span>{t("audit.what")}</span>
              <span>{t("audit.area")}</span>
              <span>{t("audit.device")}</span>
            </div>
            <ul>
              {data.items.map((e) => (
                <li
                  key={e.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-t border-border px-4 py-[14px] first:border-t-0 md:px-6 lg:grid-cols-[168px_minmax(0,1fr)_120px_minmax(0,220px)] lg:items-center lg:gap-4"
                >
                  <time dateTime={e.at} className="num order-3 col-span-2 text-body-small text-text-muted lg:order-none lg:col-span-1">
                    {dateTime.format(new Date(e.at))}
                  </time>
                  <div className="flex min-w-0 items-start gap-3">
                    <Avatar className="mt-0.5 size-[28px] text-[11px]">{initials(e.actor.name)}</Avatar>
                    <div className="grid min-w-0">
                      <p>
                        <span className="strong">{e.actor.name}</span> <span className="text-text-muted">{describe(e)}</span>
                      </p>
                      <p className="truncate text-body-small">{e.target}</p>
                    </div>
                  </div>
                  <span className="justify-self-end lg:justify-self-start">
                    <Chip>{t(`areas.${e.area}`)}</Chip>
                  </span>
                  <span className="order-4 col-span-2 truncate text-body-small text-text-muted lg:order-none lg:col-span-1">
                    {e.device} · <span className="font-mono text-mono">{e.ip}</span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </>
  );
}
