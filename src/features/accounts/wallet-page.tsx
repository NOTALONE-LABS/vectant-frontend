"use client";

import { ArrowDownLeft, KeyRound, Repeat, Send, ShieldAlert } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Amount } from "@/components/shared/amount";
import { ConfirmIdentity } from "@/components/shared/confirm-identity";
import { AddressDisplay } from "@/components/shared/copy";
import { FlowPanel } from "@/components/shared/flow-panel";
import { QrCode } from "@/components/shared/qr-code";
import { ErrorState, NotFoundState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page";
import { Card, CardHeader, Chip, CodeMark } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { openMoveFlow } from "@/features/move/store";
import { useAccess } from "@/lib/access";
import { ApiError } from "@/lib/api/client";
import { useWallet } from "@/lib/api/queries";
import { AccountActivity } from "./account-activity";
import { DetailSkeleton } from "./cash-account-page";

export function WalletPage() {
  const t = useTranslations("accounts");
  const { id } = useParams<{ id: string }>();
  const { can } = useAccess();
  const { data: wallet, error, refetch } = useWallet(id);
  const [backup, setBackup] = useState(false);
  const back = { href: "/accounts", label: t("title") };

  if (error) {
    return (
      <>
        <PageHeader title="" back={back} />
        <Card>{error instanceof ApiError && error.status === 404 ? <NotFoundState /> : <ErrorState error={error} onRetry={refetch} />}</Card>
      </>
    );
  }
  if (!wallet) return <DetailSkeleton />;

  const moves = can("payments.initiate");
  const first = wallet.holdings[0]?.id;

  return (
    <>
      <PageHeader title={wallet.name} back={back} meta={<Chip>{wallet.chain}</Chip>} />

      <Card className="grid gap-5 p-5 md:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <CodeMark code={wallet.symbol} />
          <span className="text-body-small text-text-muted">{t("selfCustodyWallet", { chain: wallet.chain })}</span>
        </div>
        <div className="grid gap-1">
          <span className="text-body-small text-text-muted">{t("value")}</span>
          <Amount value={wallet.value} size="xl" />
        </div>
        <div className="flex flex-wrap gap-2">
          {moves && (
            <Button variant="primary" onClick={() => openMoveFlow({ kind: "send", fromHoldingId: first })}>
              <Send strokeWidth={1.5} />
              {t("send")}
            </Button>
          )}
          {moves && (
            <Button onClick={() => openMoveFlow({ kind: "convert", fromHoldingId: first })}>
              <Repeat strokeWidth={1.5} />
              {t("convert")}
            </Button>
          )}
          <Button onClick={() => openMoveFlow({ kind: "receive", holdingId: first })}>
            <ArrowDownLeft strokeWidth={1.5} />
            {t("receive")}
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-5 md:gap-6">
          <Card>
            <CardHeader title={t("assets")} />
            {wallet.holdings.length === 0 ? (
              <p className="px-4 pb-6 text-body-small text-text-muted md:px-6">{t("noAssets", { chain: wallet.chain })}</p>
            ) : (
              <ul className="pb-2">
                {wallet.holdings.map((h) => (
                  <li key={h.id} className="flex min-h-16 items-center gap-3 border-t border-border px-4 py-3 first:border-t-0 md:px-6">
                    <CodeMark code={h.asset} />
                    <span className="min-w-0 flex-1">
                      <span className="strong block truncate">{h.name}</span>
                      <Amount value={h.balance} className="block font-normal text-body-small text-text-muted" />
                    </span>
                    <Amount value={h.value} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="grid gap-4 p-5 md:p-6">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 size-5 shrink-0 text-accent-text" strokeWidth={1.5} aria-hidden="true" />
              <div className="grid gap-1">
                <h2 className="strong">{t("custodyTitle")}</h2>
                <p className="text-body-small text-text-muted">{t("custodyBody")}</p>
              </div>
            </div>
            <Button className="justify-self-start" onClick={() => setBackup(true)}>
              <KeyRound strokeWidth={1.5} />
              {t("backup")}
            </Button>
          </Card>
        </div>

        <Card className="content-start">
          <CardHeader title={t("deposit")} />
          <div className="grid justify-items-center gap-4 px-4 pb-5 md:px-6 md:pb-6">
            <QrCode value={wallet.address} label={t("qrLabel", { chain: wallet.chain })} />
            <div className="w-full">
              <AddressDisplay address={wallet.address} network={wallet.chain} full label={t("address")} />
            </div>
            <Alert tone="warning" title={t("networkWarningTitle", { chain: wallet.chain })}>
              {t("networkWarningBody")}
            </Alert>
          </div>
        </Card>
      </div>

      <AccountActivity accountId={wallet.id} />

      <BackupKeyFlow open={backup} onOpenChange={setBackup} />
    </>
  );
}

/**
 * Backing up a self-custody wallet. The key never passes through this app: after confirming it's you,
 * the provider's own secure window shows it. The preview stops at the warning.
 */
function BackupKeyFlow({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations("accounts.backupFlow");
  const [step, setStep] = useState<"identity" | "warning">("identity");
  const close = (o: boolean) => {
    onOpenChange(o);
    if (!o) setStep("identity");
  };

  return (
    <FlowPanel
      open={open}
      onOpenChange={close}
      title={t("title")}
      step={step === "identity" ? 1 : 2}
      steps={2}
      stepKey={step}
      tall={false}
      onBack={step === "warning" ? () => setStep("identity") : undefined}
      footer={
        step === "warning" ? (
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => {
              toast(t("preview"));
              close(false);
            }}
          >
            {t("open")}
          </Button>
        ) : undefined
      }
    >
      {step === "identity" ? (
        <ConfirmIdentity onConfirmed={() => setStep("warning")} />
      ) : (
        <div className="grid gap-5">
          <div className="grid justify-items-center gap-3 pt-2 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-warning-subtle text-warning" aria-hidden="true">
              <KeyRound className="size-8" strokeWidth={1.5} />
            </span>
            <h3 className="text-h2">{t("warningTitle")}</h3>
          </div>
          <ul className="grid list-disc gap-2 ps-5">
            <li>{t("point1")}</li>
            <li>{t("point2")}</li>
            <li>{t("point3")}</li>
          </ul>
        </div>
      )}
    </FlowPanel>
  );
}
