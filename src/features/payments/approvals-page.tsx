"use client";

import { Clock, Layers } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { ErrorState } from "@/components/shared/states";
import { TX_ICONS, useTransactionTitle } from "@/components/shared/transaction-row";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/page";
import { Card, RowIcon } from "@/components/ui/primitives";
import { Tabs, TabsContent, TabsList } from "@/components/ui/tabs";
import { useAccess } from "@/lib/access";
import { useApprovals, useDecide, useMe } from "@/lib/api/queries";
import type { Approval, Transaction } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { negate, type Money } from "@/lib/money";
import { useBatches, useDecideBatch, type Batch } from "./api";
import { DecisionDialog, ListSkeleton } from "./shared";

/** One thing waiting for a decision: a single payment or a whole batch. */
interface Item {
  key: string;
  kind: "payment" | "batch";
  id: string;
  title: string;
  amounts: Money[];
  approval: Approval;
  at: string;
  icon: typeof Clock;
  href: string;
}

export function ApprovalsPage() {
  const t = useTranslations("payments.approvals");
  const href = useLocalePath();
  const { can, ready } = useAccess();
  const { data: me } = useMe();
  const approvals = useApprovals();
  const batches = useBatches();
  const title = useTransactionTitle();
  const decide = useDecide();
  const decideBatch = useDecideBatch();
  const format = useFormat();
  const [active, setActive] = useState<{ item: Item; decision: "approve" | "reject" } | null>(null);

  const fromTx = (tx: Transaction): Item => ({
    key: `t:${tx.id}`, kind: "payment", id: tx.id, title: title(tx), amounts: [negate(tx.amount)], approval: tx.approval!, at: tx.occurredAt,
    icon: TX_ICONS[tx.kind], href: `/transactions/${tx.id}`,
  });
  const fromBatch = (b: Batch): Item => ({
    key: `b:${b.id}`, kind: "batch", id: b.id, title: t("batchTitle", { name: b.name, count: b.count }), amounts: b.totals, approval: b.approval!, at: b.createdAt,
    icon: Layers, href: `/payments/batch/${b.id}`,
  });

  const pendingBatches = (batches.data?.items ?? []).filter((b) => b.status === "pending_approval" && b.approval);
  const waiting = [...(approvals.data?.waitingForMe.map(fromTx) ?? []), ...pendingBatches.filter((b) => b.approval!.canApprove).map(fromBatch)];
  const mine = [...(approvals.data?.requestedByMe.map(fromTx) ?? []), ...pendingBatches.filter((b) => !b.approval!.canApprove && b.createdBy === me?.user.name).map(fromBatch)];
  const others = [...(approvals.data?.others.map(fromTx) ?? []), ...pendingBatches.filter((b) => !b.approval!.canApprove && b.createdBy !== me?.user.name).map(fromBatch)];

  const canApprove = can("payments.approve");
  const tabs = [
    ...(canApprove ? [{ value: "waiting", label: t("waiting"), count: waiting.length, items: waiting, empty: [t("waitingEmptyTitle"), t("waitingEmptyBody")] }] : []),
    { value: "mine", label: t("mine"), count: mine.length, items: mine, empty: [t("mineEmptyTitle"), t("mineEmptyBody")] },
    { value: "others", label: t("others"), count: others.length, items: others, empty: [t("othersEmptyTitle"), t("othersEmptyBody")] },
  ];

  const loading = !approvals.data || !batches.data;
  const error = approvals.error ?? batches.error;

  return (
    <>
      {/* Remount once access is known, so the first tab is the right one. */}
      <Tabs key={ready ? "ready" : "loading"} defaultValue={tabs[0].value} className="grid gap-4">
        <TabsList items={tabs.map(({ value, label, count }) => ({ value, label, count: loading ? undefined : count }))} />
        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value}>
            <Card>
              {error ? (
                <ErrorState error={error} onRetry={() => { approvals.refetch(); batches.refetch(); }} />
              ) : loading ? (
                <ListSkeleton rows={3} />
              ) : tab.items.length === 0 ? (
                <EmptyState title={tab.empty[0]} body={tab.empty[1]} />
              ) : (
                <ul>
                  {tab.items.map((item) => (
                    <li key={item.key} className="grid gap-3 border-t border-border px-4 py-4 first:border-t-0 md:flex md:items-center md:px-6">
                      <Link href={href(item.href)} className="flex min-w-0 flex-1 items-center gap-3 rounded-md">
                        <RowIcon tone="warning">
                          <item.icon strokeWidth={1.5} />
                        </RowIcon>
                        <span className="min-w-0 flex-1">
                          <span className="strong block truncate hover:underline">{item.title}</span>
                          <span className="block truncate text-body-small text-text-muted">
                            {t("meta", { name: item.approval.requestedBy, when: format.when(item.at) })}
                          </span>
                          <span className="block truncate text-body-small text-text-muted">
                            {t("progress", { given: item.approval.given, required: item.approval.required })} · {item.approval.rule}
                          </span>
                        </span>
                        <span className="grid shrink-0 justify-items-end">
                          {item.amounts.map((a) => (
                            <Amount key={a.asset} value={a} />
                          ))}
                        </span>
                      </Link>
                      {item.approval.canApprove && (
                        <div className="grid grid-cols-2 gap-2 md:flex">
                          <Button size="sm" onClick={() => setActive({ item, decision: "reject" })}>
                            {t("reject")}
                          </Button>
                          <Button size="sm" variant="primary" onClick={() => setActive({ item, decision: "approve" })}>
                            {t("approve")}
                          </Button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </TabsContent>
        ))}
      </Tabs>

      <DecisionDialog
        decision={active?.decision ?? null}
        onOpenChange={(open) => !open && setActive(null)}
        subject={active ? `${active.item.amounts.map((a) => format.money(a)).join(" + ")} · ${active.item.title}` : ""}
        onDecide={(decision) =>
          active!.item.kind === "batch"
            ? decideBatch.mutateAsync({ id: active!.item.id, decision })
            : decide.mutateAsync({ id: active!.item.id, decision })
        }
      />
    </>
  );
}
