"use client";

import { CalendarClock, Pause, Play, Plus, Repeat as RepeatIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { ErrorState } from "@/components/shared/states";
import { useTransactionTitle } from "@/components/shared/transaction-row";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/page";
import { Card, Chip, RowIcon } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { openMoveFlow } from "@/features/move/store";
import { useAccess } from "@/lib/access";
import { useErrorMessage } from "@/lib/api/errors";
import { useCancelTransaction } from "@/lib/api/queries";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { useSchedules, useUpdateSchedule, type Schedule } from "./api";
import { ConfirmDialog, ListSkeleton } from "./shared";

export function ScheduledPage() {
  const t = useTranslations("payments.scheduled");
  const { can } = useAccess();
  const { data, error, refetch } = useSchedules();
  const update = useUpdateSchedule();
  const cancel = useCancelTransaction();
  const errorMessage = useErrorMessage();
  const [cancelling, setCancelling] = useState<Schedule | null>(null);
  const manage = can("payments.initiate");

  const togglePause = (s: Schedule) =>
    update.mutate(
      { id: s.transaction.id, paused: !s.paused },
      { onSuccess: () => toast(s.paused ? t("resumed") : t("paused")), onError: (e) => toast(errorMessage(e)) },
    );

  const doCancel = () => {
    if (!cancelling) return;
    cancel.mutate(cancelling.transaction.id, {
      onSuccess: () => {
        toast(t("cancelled"));
        setCancelling(null);
      },
    });
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[60ch] text-body-small text-text-muted">{t("intro")}</p>
        {manage && (
          <Button size="sm" onClick={() => openMoveFlow({ kind: "send" })}>
            <Plus strokeWidth={1.5} />
            {t("new")}
          </Button>
        )}
      </div>

      <Card aria-label={t("listLabel")}>
        {error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : !data ? (
          <ListSkeleton rows={2} />
        ) : data.items.length === 0 ? (
          <EmptyState
            title={t("emptyTitle")}
            body={t("emptyBody")}
            action={manage && <Button variant="primary" onClick={() => openMoveFlow({ kind: "send" })}>{t("new")}</Button>}
          />
        ) : (
          <ul>
            {data.items.map((s) => (
              <ScheduleRow key={s.transaction.id} schedule={s} manage={manage} onPause={() => togglePause(s)} onCancel={() => setCancelling(s)} />
            ))}
          </ul>
        )}
      </Card>

      <ConfirmDialog
        open={cancelling !== null}
        onOpenChange={(open) => !open && setCancelling(null)}
        title={t("cancelTitle")}
        body={cancelling?.repeat === "none" ? t("cancelBodyOnce") : t("cancelBodyRepeat")}
        confirm={t("cancel")}
        onConfirm={doCancel}
        busy={cancel.isPending}
        error={cancel.error ? errorMessage(cancel.error) : undefined}
      />
    </>
  );
}

function ScheduleRow({ schedule: s, manage, onPause, onCancel }: { schedule: Schedule; manage: boolean; onPause: () => void; onCancel: () => void }) {
  const t = useTranslations("payments.scheduled");
  const format = useFormat();
  const href = useLocalePath();
  const title = useTransactionTitle()(s.transaction);
  const date = s.transaction.scheduledFor ? format.day(s.transaction.scheduledFor) : "—";
  const when = s.repeat === "none" ? t("once", { date }) : t(`repeat.${s.repeat}`, { date });

  return (
    <li className="grid gap-3 border-t border-border px-4 py-4 first:border-t-0 md:flex md:items-center md:px-6">
      <Link href={href(`/transactions/${s.transaction.id}`)} className="flex min-w-0 flex-1 items-center gap-3">
        <RowIcon>{s.repeat === "none" ? <CalendarClock strokeWidth={1.5} /> : <RepeatIcon strokeWidth={1.5} />}</RowIcon>
        <span className="min-w-0 flex-1">
          <span className="strong block truncate hover:underline">{title}</span>
          <span className="block truncate text-body-small text-text-muted">
            {[when, s.transaction.account.name, s.transaction.note].filter(Boolean).join(" · ")}
          </span>
        </span>
        <span className="grid shrink-0 justify-items-end gap-0.5">
          <Amount value={s.transaction.amount} />
          {s.paused ? <Chip variant="warning" icon={<Pause strokeWidth={1.5} />}>{t("pausedChip")}</Chip> : <Chip>{t("activeChip")}</Chip>}
        </span>
      </Link>
      {manage && (
        <div className="grid grid-cols-2 gap-2 md:flex">
          <Button size="sm" onClick={onPause}>
            {s.paused ? <Play strokeWidth={1.5} /> : <Pause strokeWidth={1.5} />}
            {s.paused ? t("resume") : t("pause")}
          </Button>
          <Button size="sm" variant="ghost" onClick={onCancel}>
            {t("cancel")}
          </Button>
        </div>
      )}
    </li>
  );
}
