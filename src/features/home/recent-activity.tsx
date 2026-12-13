"use client";

import Link from "next/link";
import { useTranslations } from "use-intl";
import { ErrorState } from "@/components/shared/states";
import { TransactionRow } from "@/components/shared/transaction-row";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, Skeleton } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { useAccess } from "@/lib/access";
import { useRecentTransactions } from "@/lib/api/queries";
import { useLocalePath } from "@/lib/i18n/navigation";

export function RecentActivity() {
  const t = useTranslations();
  const href = useLocalePath();
  const { can } = useAccess();
  const { data, error, refetch } = useRecentTransactions(6);

  return (
    <Card>
      <CardHeader title={t("home.recent")}>
        {can("payments.view") && (
          <Button asChild variant="ghost" size="sm">
            <Link href={href("/payments")}>{t("common.seeAll")}</Link>
          </Button>
        )}
      </CardHeader>
      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data ? (
        <div aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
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
      ) : data.items.length === 0 ? (
        <p className="px-4 pb-6 text-body-small text-text-muted md:px-6">{t("home.noActivity")}</p>
      ) : (
        <ul>
          {data.items.map((tx) => (
            <li key={tx.id} className="border-t border-border first:border-t-0">
              <TransactionRow tx={tx} onOpen={() => toast(t("common.comingSoon"))} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
