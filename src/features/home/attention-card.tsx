"use client";

import { ChevronRight, Clock, FileText, TriangleAlert, X } from "lucide-react";
import { useTranslations } from "use-intl";
import { Badge, Card, CardHeader, RowIcon } from "@/components/ui/primitives";
import Link from "next/link";
import { useLocalePath } from "@/lib/i18n/navigation";
import { useAttention } from "@/lib/api/queries";
import type { AttentionItem } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";

/** Things waiting on the user. Removed entirely when there is nothing to act on. */
export function AttentionCard() {
  const t = useTranslations();
  const format = useFormat();
  const href = useLocalePath();
  const { data } = useAttention();
  const items = data?.items.slice(0, 5) ?? [];
  if (items.length === 0) return null;

  const describe = (item: AttentionItem) => {
    switch (item.type) {
      case "approvals":
        return {
          to: "/payments/approvals",
          tone: "warning" as const,
          icon: <Clock strokeWidth={1.5} />,
          title: t("home.attentionApprovals", { count: item.count }),
          detail: t("home.attentionApprovalsDetail", {
            count: item.count,
            more: item.count - 1,
            amount: format.money(item.sample.amount),
            name: item.sample.counterparty,
          }),
        };
      case "payment_failed":
        return {
          to: `/transactions/${item.transactionId}`,
          tone: "negative" as const,
          icon: <X strokeWidth={1.5} />,
          title: t("home.attentionFailed", { name: item.counterparty }),
          detail: t("home.attentionFailedDetail", { amount: format.money(item.amount), reason: item.reason }),
        };
      case "loan_health":
        return {
          to: `/borrow/${item.loanId}`,
          tone: "warning" as const,
          icon: <TriangleAlert strokeWidth={1.5} />,
          title: t("home.attentionLoan"),
          detail: t("home.attentionLoanDetail", { asset: item.asset, ltv: format.percent(item.ltv), limit: format.percent(item.liquidationLtv) }),
        };
      case "document_needed":
        return {
          to: "/settings/business",
          tone: "accent" as const,
          icon: <FileText strokeWidth={1.5} />,
          title: t("home.attentionDocument"),
          detail: t("home.attentionDocumentDetail", { document: item.document, person: item.person }),
        };
    }
  };

  return (
    <Card>
      <CardHeader title={t("home.attention")}>
        <Badge>{items.length}</Badge>
      </CardHeader>
      <ul>
        {items.map((item) => {
          const d = describe(item);
          return (
            <li key={item.id} className="border-t border-border first:border-t-0">
              <Link
                href={href(d.to)}
                className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-start transition-colors duration-fast ease-standard hover:bg-surface-sunken md:px-6 [li:last-child>&]:rounded-b-xl"
              >
                <RowIcon tone={d.tone}>{d.icon}</RowIcon>
                <span className="min-w-0 flex-1">
                  <span className="strong block">{d.title}</span>
                  <span className="block text-body-small text-text-muted">{d.detail}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
