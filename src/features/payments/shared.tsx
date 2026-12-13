"use client";

import { Check, Clock, Info, Minus, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useTranslations } from "use-intl";
import { ConfirmIdentity } from "@/components/shared/confirm-identity";
import { ResultHeader } from "@/components/shared/result";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert } from "@/components/ui/feedback";
import { Avatar, Chip, Skeleton } from "@/components/ui/primitives";
import { useErrorMessage } from "@/lib/api/errors";
import type { Approval, TransactionStatus } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { initials } from "@/lib/utils";
import type { BatchRow, BatchStatus } from "./api";

/** Words for each transaction status, for filters, exports and receipts. */
export function useStatusLabel() {
  const t = useTranslations("tx");
  const labels: Record<TransactionStatus, string> = {
    completed: t("statusCompleted"), processing: t("statusProcessing"), pending_approval: t("statusPending"), scheduled: t("statusScheduled"),
    failed: t("statusFailed"), rejected: t("statusRejected"), declined: t("statusDeclined"),
  };
  return (status: TransactionStatus) => labels[status];
}

/** "11 Dec, 09:14" */
export function useDateTime() {
  const format = useFormat();
  return (iso: string) => `${format.day(iso)}, ${format.time(iso)}`;
}

export function BatchStatusChip({ status }: { status: BatchStatus }) {
  const t = useTranslations("payments.batch.status");
  switch (status) {
    case "pending_approval":
      return <Chip variant="warning" icon={<Clock strokeWidth={1.5} />}>{t("pending_approval")}</Chip>;
    case "processing":
      return <Chip variant="info" icon={<Info strokeWidth={1.5} />}>{t("processing")}</Chip>;
    case "completed":
      return <Chip variant="positive" icon={<Check strokeWidth={1.5} />}>{t("completed")}</Chip>;
    case "partial":
      return <Chip variant="warning" icon={<Info strokeWidth={1.5} />}>{t("partial")}</Chip>;
    case "failed":
      return <Chip variant="negative" icon={<X strokeWidth={1.5} />}>{t("failed")}</Chip>;
    case "rejected":
      return <Chip variant="negative" icon={<X strokeWidth={1.5} />}>{t("rejected")}</Chip>;
  }
}

export function BatchRowChip({ status }: { status: BatchRow["status"] }) {
  const t = useTranslations("payments.batch.row");
  switch (status) {
    case "paid":
      return <Chip variant="positive" icon={<Check strokeWidth={1.5} />}>{t("paid")}</Chip>;
    case "failed":
      return <Chip variant="negative" icon={<X strokeWidth={1.5} />}>{t("failed")}</Chip>;
    case "cancelled":
      return <Chip icon={<Minus strokeWidth={1.5} />}>{t("cancelled")}</Chip>;
    case "waiting":
      return <Chip variant="warning" icon={<Clock strokeWidth={1.5} />}>{t("waiting")}</Chip>;
  }
}

/** Who has to approve, and where each of them stands. */
export function ApproversList({ approval }: { approval: Approval }) {
  const t = useTranslations("payments.approval");
  const when = useDateTime();
  return (
    <ul className="grid gap-3">
      {approval.approvers.map((a) => (
        <li key={a.id} className="flex items-center gap-3">
          <Avatar>{initials(a.name)}</Avatar>
          <span className="min-w-0 flex-1">
            <span className="strong block truncate">{a.name}</span>
            <span className="block text-body-small text-text-muted">
              {a.decision === "waiting" ? t("waiting") : `${t(a.decision)}${a.at ? ` · ${when(a.at)}` : ""}`}
            </span>
          </span>
          {a.decision === "approved" && <Chip variant="positive" icon={<Check strokeWidth={1.5} />}>{t("approved")}</Chip>}
          {a.decision === "rejected" && <Chip variant="negative" icon={<X strokeWidth={1.5} />}>{t("rejected")}</Chip>}
        </li>
      ))}
    </ul>
  );
}

/** The rule, the count and the people, as one block. */
export function ApprovalSummary({ approval }: { approval: Approval }) {
  const t = useTranslations("payments.approval");
  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <p className="strong">{t("progress", { given: approval.given, required: approval.required })}</p>
        <p className="text-body-small text-text-muted">{approval.rule}</p>
        <p className="text-body-small text-text-muted">{t("requestedBy", { name: approval.requestedBy })}</p>
      </div>
      <ApproversList approval={approval} />
    </div>
  );
}

type Decision = "approve" | "reject";

/**
 * Approve or reject something that is waiting. Approving moves money, so it asks
 * "Confirm it's you" first; rejecting moves nothing and only asks to be sure.
 */
export function DecisionDialog({
  decision,
  onOpenChange,
  subject,
  onDecide,
}: {
  decision: Decision | null;
  onOpenChange: (open: boolean) => void;
  /** One line naming what is being decided, e.g. "HK$97,344.00 to Shenzhen Brightway". */
  subject: ReactNode;
  onDecide: (decision: Decision) => Promise<unknown>;
}) {
  const t = useTranslations("payments.approval");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const [state, setState] = useState<{ busy: boolean; error?: unknown; done?: Decision }>({ busy: false });
  const close = (open: boolean) => {
    if (!open) setState({ busy: false });
    onOpenChange(open);
  };

  const run = async (d: Decision) => {
    setState({ busy: true });
    try {
      await onDecide(d);
      setState({ busy: false, done: d });
    } catch (error) {
      setState({ busy: false, error });
    }
  };

  const title = decision === "reject" ? t("rejectTitle") : t("approveTitle");

  return (
    <Dialog open={decision !== null} onOpenChange={close} title={title}>
      <div className="grid gap-5 p-5 pt-3">
        {state.done ? (
          <>
            <ResultHeader tone={state.done === "approve" ? "success" : "failed"} title={state.done === "approve" ? t("approvedTitle") : t("rejectedTitle")}>
              {state.done === "approve" ? t("approvedBody") : t("rejectedBody")}
            </ResultHeader>
            <Button variant="primary" size="lg" onClick={() => close(false)}>
              {tc("done")}
            </Button>
          </>
        ) : (
          <>
            <p className="rounded-lg bg-surface-sunken p-3 text-center text-body-small">{subject}</p>
            {state.error !== undefined && <Alert tone="negative" title={errorMessage(state.error)} />}
            {decision === "approve" ? (
              <ConfirmIdentity busy={state.busy} onConfirmed={() => run("approve")} />
            ) : (
              <>
                <p className="text-text-muted">{t("rejectBody")}</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button size="lg" onClick={() => close(false)}>
                    {tc("cancel")}
                  </Button>
                  <Button variant="destructive" size="lg" loading={state.busy} onClick={() => run("reject")}>
                    {t("reject")}
                  </Button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}

/** Ask once before something that can't be undone. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  body,
  confirm,
  onConfirm,
  busy,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body: ReactNode;
  confirm: string;
  onConfirm: () => void;
  busy?: boolean;
  error?: string;
}) {
  const tc = useTranslations("common");
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title}>
      <div className="grid gap-5 p-5 pt-3">
        <div className="text-text-muted">{body}</div>
        {error && <Alert tone="negative" title={error} />}
        <div className="grid grid-cols-2 gap-2">
          <Button size="lg" onClick={() => onOpenChange(false)}>
            {tc("cancel")}
          </Button>
          <Button variant="destructive" size="lg" loading={busy} onClick={onConfirm}>
            {confirm}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

/** Placeholder rows while a list loads. */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex min-h-16 items-center gap-3 border-t border-border px-4 py-3 first:border-t-0 md:px-6">
          <Skeleton className="size-10 !rounded-full" />
          <span className="grid flex-1 gap-1.5">
            <Skeleton className="h-4 w-[192px] max-w-full" />
            <Skeleton className="h-[14px] w-[112px]" />
          </span>
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </div>
  );
}

/** Saves text as a file in the browser. */
export function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
