"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useLocalePath } from "@/lib/i18n/navigation";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card, CodeMark, interactiveCard, Skeleton } from "@/components/ui/primitives";
import { useAccess } from "@/lib/access";
import { useCashAccounts, useWallets } from "@/lib/api/queries";
import { useFormat } from "@/lib/i18n/format";
import { isZero, type Money } from "@/lib/money";
import { cn } from "@/lib/utils";
import { AddWalletFlow, OpenAccountFlow } from "./open-flows";

const grid = "grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4";
const tile = cn(interactiveCard, "grid w-full gap-5 p-5");

export function AccountsPage() {
  const t = useTranslations();
  const format = useFormat();
  const { can } = useAccess();
  const href = useLocalePath();
  const cash = useCashAccounts();
  const wallets = useWallets();
  const [flow, setFlow] = useState<"account" | "wallet" | null>(null);
  const openAccount = () => setFlow("account");
  const manage = can("accounts.manage");

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-h1">{t("accounts.title")}</h1>
        {manage && (
          <Button onClick={openAccount}>
            <Plus strokeWidth={1.5} />
            {t("accounts.open")}
          </Button>
        )}
      </div>

      <Group title={t("accounts.cash")} total={cash.data?.total} error={cash.error} onRetry={cash.refetch} loading={!cash.data}>
        {cash.data?.items.map((account) => (
          <Link key={account.id} className={tile} href={href(`/accounts/cash/${account.id}`)}>
            <TileHead mark={account.jurisdiction.code} title={account.name} detail={`${account.currency} · ${account.jurisdiction.name}`} />
            <Amount value={account.balance} size="md" />
          </Link>
        ))}
        {cash.data?.items.length === 0 && !manage && <p className="text-body-small text-text-muted">{t("accounts.emptyCash")}</p>}
        {manage && <NewTile label={t("accounts.openCash")} onClick={openAccount} />}
      </Group>

      <Group title={t("accounts.wallets")} total={wallets.data?.total} error={wallets.error} onRetry={wallets.refetch} loading={!wallets.data}>
        {wallets.data?.items.map((wallet) => {
          const held = wallet.holdings.filter((h) => !isZero(h.balance));
          return (
            <Link key={wallet.id} className={tile} href={href(`/accounts/wallets/${wallet.id}`)}>
              <TileHead mark={wallet.symbol} title={wallet.name} detail={`${wallet.chain} · ${t("accounts.assetCount", { count: held.length })}`} />
              <span className="grid">
                <Amount value={wallet.value} size="md" />
                <span className="num truncate text-body-small text-text-muted">{held.map((h) => format.money(h.balance)).join(" · ")}</span>
              </span>
            </Link>
          );
        })}
        {manage && <NewTile label={t("accounts.createWallet")} onClick={() => setFlow("wallet")} />}
      </Group>

      <OpenAccountFlow open={flow === "account"} onOpenChange={(o) => setFlow(o ? "account" : null)} />
      <AddWalletFlow open={flow === "wallet"} onOpenChange={(o) => setFlow(o ? "wallet" : null)} />
    </>
  );
}

function Group({ title, total, error, onRetry, loading, children }: { title: string; total?: Money; error: unknown; onRetry: () => void; loading: boolean; children: ReactNode }) {
  const t = useTranslations("common");
  const format = useFormat();
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-4" aria-label={title}>
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h2 className="text-h3">{title}</h2>
        {total && <span className="num text-body-small text-text-muted">{t("total", { amount: format.money(total) })}</span>}
      </div>
      {error ? (
        <Card>
          <ErrorState error={error} onRetry={onRetry} />
        </Card>
      ) : loading ? (
        <div className={grid} aria-busy="true">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-[132px] !rounded-xl" />
          ))}
        </div>
      ) : (
        <div className={grid}>{children}</div>
      )}
    </section>
  );
}

function TileHead({ mark, title, detail }: { mark: string; title: string; detail: string }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <CodeMark code={mark} />
      <span className="min-w-0">
        <span className="strong block truncate">{title}</span>
        <span className="block truncate text-body-small text-text-muted">{detail}</span>
      </span>
    </span>
  );
}

function NewTile({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="grid min-h-[132px] place-content-center justify-items-center gap-2 rounded-xl border border-dashed border-border-strong font-medium text-text-muted transition-colors duration-fast ease-standard hover:bg-surface-sunken hover:text-text"
    >
      <Plus className="size-5" strokeWidth={1.5} aria-hidden="true" />
      {label}
    </button>
  );
}
