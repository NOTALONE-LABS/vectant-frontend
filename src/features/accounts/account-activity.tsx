"use client";

import { useTranslations } from "use-intl";
import { ErrorState } from "@/components/shared/states";
import { TransactionRow } from "@/components/shared/transaction-row";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, Skeleton } from "@/components/ui/primitives";
import { useTransactionPages } from "@/lib/api/queries";

/** Activity for one account or wallet, newest first, with "Show more". */
export function AccountActivity({ accountId }: { accountId: string }) {
  const t = useTranslations();
  const pages = useTransactionPages({ accountId, limit: 10 });
  const items = pages.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <Card>
      <CardHeader title={t("accounts.activity")} />
      {pages.error ? (
        <ErrorState error={pages.error} onRetry={pages.refetch} />
      ) : !pages.data ? (
        <div aria-busy="true">
          {[0, 1, 2].map((i) => (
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
      ) : items.length === 0 ? (
        <p className="px-4 pb-6 text-body-small text-text-muted md:px-6">{t("accounts.noActivity")}</p>
      ) : (
        <>
          <ul>
            {items.map((tx) => (
              <li key={tx.id} className="border-t border-border first:border-t-0">
                <TransactionRow tx={tx} showAccount={false} />
              </li>
            ))}
          </ul>
          {pages.hasNextPage && (
            <div className="border-t border-border p-3 text-center">
              <Button variant="ghost" onClick={() => pages.fetchNextPage()} loading={pages.isFetchingNextPage}>
                {t("common.loadMore")}
              </Button>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
