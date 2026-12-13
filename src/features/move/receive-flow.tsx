"use client";

import { Share2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslations } from "use-intl";
import { AddressDisplay, DetailRows } from "@/components/shared/copy";
import { FlowPanel } from "@/components/shared/flow-panel";
import { QrCode } from "@/components/shared/qr-code";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Skeleton } from "@/components/ui/primitives";
import { Tabs, TabsContent, TabsList } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { useCashAccount, useHoldings, useMe, useWallet } from "@/lib/api/queries";
import type { Holding } from "@/lib/api/types";
import { HoldingGroups, labelOf, StepHeading } from "./parts";
import { useMoveFlow, type MoveFlow } from "./store";

/** Shares through the system sheet where there is one, otherwise copies. */
async function share(text: string, title: string, copied: string) {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text });
      return;
    } catch {
      // Cancelled, or not allowed here: fall back to copying.
    }
  }
  await navigator.clipboard?.writeText(text).catch(() => {});
  toast(copied);
}

export function ReceiveFlow({ flow }: { flow: Extract<MoveFlow, { kind: "receive" }> }) {
  const t = useTranslations("move");
  const tc = useTranslations("common");
  const { close } = useMoveFlow();
  const holdingsQ = useHoldings();
  const holdings = useMemo(() => holdingsQ.data?.items ?? [], [holdingsQ.data]);
  const [id, setId] = useState(flow.holdingId);
  const [picked, setPicked] = useState(Boolean(flow.holdingId));
  const holding = holdings.find((h) => h.id === id);
  const showDetails = picked && holding;

  return (
    <FlowPanel
      open
      onOpenChange={(o) => !o && close()}
      title={t("receive.title")}
      stepKey={showDetails ? "details" : "pick"}
      onBack={showDetails && !flow.holdingId ? () => setPicked(false) : undefined}
      footer={
        !showDetails ? (
          <Button variant="primary" size="lg" disabled={!holding} onClick={() => setPicked(true)}>
            {tc("continue")}
          </Button>
        ) : undefined
      }
    >
      {holdingsQ.isPending ? (
        <div className="grid gap-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : showDetails ? (
        holding.kind === "cash" ? <CashDetails holding={holding} /> : <WalletDetails holding={holding} />
      ) : (
        <>
          <StepHeading>{t("receive.pickTitle")}</StepHeading>
          <HoldingGroups holdings={holdings} value={id} onChange={setId} label={t("receive.pickTitle")} />
        </>
      )}
    </FlowPanel>
  );
}

function CashDetails({ holding }: { holding: Holding }) {
  const t = useTranslations("move");
  const { data: account, isPending } = useCashAccount(holding.accountId ?? holding.id);
  const { data: me } = useMe();
  if (isPending) return <Skeleton className="h-[256px]" />;
  if (!account || account.status === "pending" || account.rails.length === 0) return <Alert tone="info" title={t("receive.pending")} />;

  const text = (rail: (typeof account.rails)[number]) =>
    [t("receive.shareCash", { business: me?.business.name ?? "", account: labelOf(holding) }), rail.name, ...rail.details.map((x) => `${x.label}: ${x.value}`)].join("\n");

  return (
    <>
      <p className="text-text-muted">{t("receive.cashBody", { currency: account.currency })}</p>
      <Tabs defaultValue={account.rails[0].name}>
        {account.rails.length > 1 && <TabsList items={account.rails.map((r) => ({ value: r.name, label: r.name }))} />}
        {account.rails.map((rail) => (
          <TabsContent key={rail.name} value={rail.name} className="grid gap-4 pt-2 outline-none">
            <DetailRows items={rail.details} />
            <Button size="lg" onClick={() => share(text(rail), labelOf(holding), t("receive.shared"))}>
              <Share2 strokeWidth={1.5} />
              {t("receive.share")}
            </Button>
          </TabsContent>
        ))}
      </Tabs>
    </>
  );
}

function WalletDetails({ holding }: { holding: Holding }) {
  const t = useTranslations("move");
  const { data: wallet, isPending } = useWallet(holding.walletId ?? "");
  if (isPending || !wallet) return <Skeleton className="h-[256px]" />;
  const chain = wallet.chain;
  return (
    <>
      <p className="text-text-muted">{t("receive.walletBody", { asset: holding.asset, chain })}</p>
      <div className="grid justify-items-center gap-4 rounded-xl border border-border bg-surface p-5">
        <QrCode value={wallet.address} label={t("receive.qrLabel", { chain })} />
        <div className="grid w-full gap-1">
          <span className="text-body-small text-text-muted">{t("receive.addressLabel")}</span>
          <AddressDisplay address={wallet.address} network={chain} full label={t("receive.addressLabel")} />
        </div>
      </div>
      <Alert tone="warning" title={t("receive.networkTitle", { chain })}>
        {t("receive.networkBody")}
      </Alert>
      <Button size="lg" onClick={() => share(wallet.address, `${holding.asset} · ${chain}`, t("receive.shared"))}>
        <Share2 strokeWidth={1.5} />
        {t("receive.shareAddress")}
      </Button>
    </>
  );
}
