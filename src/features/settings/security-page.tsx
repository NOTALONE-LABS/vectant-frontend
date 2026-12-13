"use client";

import { CircleCheck, Fingerprint, KeyRound, Laptop, ShieldAlert, Smartphone } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useTranslations } from "use-intl";
import { ConfirmIdentity } from "@/components/shared/confirm-identity";
import { middle } from "@/components/shared/copy";
import { ResultHeader } from "@/components/shared/result";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/dialog";
import { Alert } from "@/components/ui/feedback";
import { TextField } from "@/components/ui/field";
import { Card, CardHeader, Chip, CodeMark, RowIcon, Skeleton } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api/client";
import { useErrorMessage } from "@/lib/api/errors";
import { useWallets } from "@/lib/api/queries";
import type { Wallet as WalletInfo } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { useAddPasskey, useBackupWallet, useEndSession, useRemovePasskey, useSecurity, useSetTwoStep } from "./api";
import type { Passkey, Security } from "./model";
import { SettingsHeader } from "./settings-page";

const rowClass = "flex flex-wrap items-center gap-3 border-t border-border px-4 py-4 first:border-t-0 md:flex-nowrap md:px-6";

/** Personal security: passkeys, two-step verification, embedded wallets and signed-in devices. */
export function SecurityPage() {
  const { data, error, refetch } = useSecurity();
  return (
    <>
      <SettingsHeader section="security" />
      {error ? (
        <Card>
          <ErrorState error={error} onRetry={refetch} />
        </Card>
      ) : !data ? (
        [0, 1, 2].map((i) => <Skeleton key={i} className="h-[160px] !rounded-xl" />)
      ) : (
        <>
          <Passkeys security={data} />
          <TwoStep security={data} />
          <Wallets security={data} />
          <Sessions security={data} />
        </>
      )}
    </>
  );
}

/** Says why a sign-in method can't go: there must always be one left. */
function useSecurityError() {
  const t = useTranslations("settings.security");
  const errorMessage = useErrorMessage();
  return (error: unknown) => (error instanceof ApiError && error.code === "last_method" ? t("lastMethod") : errorMessage(error));
}

function Passkeys({ security }: { security: Security }) {
  const t = useTranslations("settings.security");
  const format = useFormat();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Passkey>();
  const remove = useRemovePasskey();
  const message = useSecurityError();

  return (
    <Card>
      <CardHeader title={t("passkeys")}>
        <Button size="sm" onClick={() => setAdding(true)}>
          {t("addPasskey")}
        </Button>
      </CardHeader>
      <p className="px-4 pb-3 text-body-small text-text-muted md:px-6">{t("passkeysBody")}</p>
      <ul className="border-t border-border">
        {security.passkeys.map((key) => (
          <li key={key.id} className={rowClass}>
            <RowIcon>
              <Fingerprint strokeWidth={1.5} />
            </RowIcon>
            <span className="grid min-w-0 flex-1">
              <span className="strong truncate">{key.name}</span>
              <span className="text-body-small text-text-muted">
                {t("added", { date: format.day(key.createdAt) })}
                {key.lastUsedAt && ` · ${t("lastUsed", { when: format.when(key.lastUsedAt) })}`}
              </span>
            </span>
            <Button size="sm" variant="ghost" className="ms-auto !text-negative" onClick={() => setRemoving(key)}>
              {t("remove")}
            </Button>
          </li>
        ))}
      </ul>
      {adding && <AddPasskeyDialog onClose={() => setAdding(false)} />}
      {removing && (
        <ConfirmDialog
          title={t("removePasskey")}
          body={t("removePasskeyBody", { name: removing.name })}
          action={t("remove")}
          destructive
          pending={remove.isPending}
          error={remove.isError ? message(remove.error) : undefined}
          onClose={() => {
            setRemoving(undefined);
            remove.reset();
          }}
          onConfirmed={(done, fail) =>
            remove.mutate(removing.id, {
              onSuccess: () => {
                toast(t("passkeyRemoved", { name: removing.name }));
                done();
              },
              onError: fail,
            })
          }
        />
      )}
    </Card>
  );
}

function AddPasskeyDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations("settings.security");
  const add = useAddPasskey();
  const message = useSecurityError();
  const [name, setName] = useState(() => (typeof navigator !== "undefined" && /iPhone|Android/i.test(navigator.userAgent) ? "Phone" : "This computer"));
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={t("addPasskey")}>
      <form
        className="grid grid-cols-[minmax(0,1fr)] gap-4 px-6 pb-6 pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate(name, {
            onSuccess: () => {
              toast(t("passkeyAdded", { name }));
              onClose();
            },
          });
        }}
      >
        <p className="text-text-muted">{t("addPasskeyBody")}</p>
        <TextField label={t("passkeyName")} hint={t("passkeyNameHint")} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoFocus />
        {add.isError && <Alert tone="negative" title={message(add.error)} />}
        <Button type="submit" variant="primary" size="lg" loading={add.isPending} disabled={!name.trim()}>
          <Fingerprint strokeWidth={1.5} />
          {t("createPasskey")}
        </Button>
      </form>
    </Dialog>
  );
}

function TwoStep({ security }: { security: Security }) {
  const t = useTranslations("settings.security");
  const set = useSetTwoStep();
  const message = useSecurityError();
  const [turningOff, setTurningOff] = useState<"app" | "sms">();

  const change = (method: "app" | "sms", on: boolean) => {
    if (on) set.mutate({ [method]: true }, { onSuccess: () => toast(t("twoStepOn", { method: t(`methods.${method}`) })) });
    else setTurningOff(method);
  };

  return (
    <Card>
      <CardHeader title={t("twoStep")} />
      <div className="grid gap-2 px-4 pb-5 md:px-6">
        <p className="text-body-small text-text-muted">{t("twoStepBody")}</p>
        <Switch checked={security.twoStep.app} onCheckedChange={(on) => change("app", on)} label={t("methods.app")} hint={t("appHint")} />
        <Switch checked={security.twoStep.sms} onCheckedChange={(on) => change("sms", on)} label={t("methods.sms")} hint={t("smsHint", { phone: security.twoStep.phone })} />
        {set.isError && !turningOff && <Alert tone="negative" title={message(set.error)} />}
      </div>
      {turningOff && (
        <ConfirmDialog
          title={t("turnOff", { method: t(`methods.${turningOff}`) })}
          body={t("turnOffBody")}
          action={t("turnOffAction")}
          destructive
          pending={set.isPending}
          error={set.isError ? message(set.error) : undefined}
          onClose={() => {
            setTurningOff(undefined);
            set.reset();
          }}
          onConfirmed={(done, fail) =>
            set.mutate(
              { [turningOff]: false },
              {
                onSuccess: () => {
                  toast(t("twoStepOff", { method: t(`methods.${turningOff}`) }));
                  done();
                },
                onError: fail,
              },
            )
          }
        />
      )}
    </Card>
  );
}

/** Embedded wallets are created at sign-up and held only by the business. Backing up is the member's job. */
function Wallets({ security }: { security: Security }) {
  const t = useTranslations("settings.security");
  const format = useFormat();
  const wallets = useWallets();
  const [backingUp, setBackingUp] = useState<WalletInfo>();

  return (
    <Card>
      <CardHeader title={t("wallets")} />
      <p className="px-4 pb-3 text-body-small text-text-muted md:px-6">{t("walletsBody")}</p>
      {wallets.error ? (
        <ErrorState error={wallets.error} onRetry={wallets.refetch} />
      ) : !wallets.data ? (
        <div className="px-6 pb-6">
          <Skeleton className="h-10 w-full" />
        </div>
      ) : (
        <ul className="border-t border-border">
          {wallets.data.items.map((w) => {
            const backedUp = security.walletBackups[w.id];
            return (
              <li key={w.id} className={rowClass}>
                <CodeMark code={w.symbol} />
                <span className="grid min-w-0 flex-1">
                  <span className="strong truncate">{w.chain}</span>
                  <span className="truncate font-mono text-mono text-text-muted" title={w.address}>
                    {middle(w.address)}
                  </span>
                </span>
                {backedUp ? (
                  <span className="text-body-small text-text-muted">{t("backedUpOn", { date: format.day(backedUp) })}</span>
                ) : (
                  <Chip variant="warning" icon={<ShieldAlert strokeWidth={1.5} />}>{t("notBackedUp")}</Chip>
                )}
                <Button size="sm" variant={backedUp ? "secondary" : "primary"} className="ms-auto" onClick={() => setBackingUp(w)}>
                  <KeyRound strokeWidth={1.5} />
                  {t("backUp")}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {backingUp && <BackupDialog wallet={backingUp} onClose={() => setBackingUp(undefined)} />}
    </Card>
  );
}

function BackupDialog({ wallet, onClose }: { wallet: WalletInfo; onClose: () => void }) {
  const t = useTranslations("settings.security");
  const tc = useTranslations("common");
  const backup = useBackupWallet();
  const errorMessage = useErrorMessage();
  const [step, setStep] = useState<"identity" | "warning" | "done">("identity");

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={t("backupTitle", { chain: wallet.chain })} onBack={step === "warning" ? () => setStep("identity") : undefined}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-6 pb-6 pt-4">
        {step === "identity" && <ConfirmIdentity onConfirmed={() => setStep("warning")} />}
        {step === "warning" && (
          <>
            <Alert tone="warning" title={t("backupWarningTitle")}>
              {t("backupWarningBody")}
            </Alert>
            <ul className="grid list-disc gap-1.5 ps-5 text-body-small">
              <li>{t("backupPoint1")}</li>
              <li>{t("backupPoint2")}</li>
              <li>{t("backupPoint3")}</li>
            </ul>
            {backup.isError && <Alert tone="negative" title={errorMessage(backup.error)} />}
            <Button variant="primary" size="lg" loading={backup.isPending} onClick={() => backup.mutate(wallet.id, { onSuccess: () => setStep("done") })}>
              {t("backupSave")}
            </Button>
          </>
        )}
        {step === "done" && (
          <>
            <ResultHeader tone="success" title={t("backupDone")}>
              {t("backupDoneBody", { chain: wallet.chain })}
            </ResultHeader>
            <Button variant="primary" size="lg" onClick={onClose}>
              {tc("done")}
            </Button>
          </>
        )}
      </div>
    </Dialog>
  );
}

function Sessions({ security }: { security: Security }) {
  const t = useTranslations("settings.security");
  const format = useFormat();
  const end = useEndSession();
  const [endingAll, setEndingAll] = useState(false);
  const others = security.sessions.filter((s) => !s.current);

  return (
    <Card>
      <CardHeader title={t("sessions")}>
        {others.length > 0 && (
          <Button size="sm" variant="ghost" className="!text-negative" onClick={() => setEndingAll(true)}>
            {t("signOutOthers")}
          </Button>
        )}
      </CardHeader>
      <ul className="border-t border-border">
        {security.sessions.map((s) => (
          <li key={s.id} className={rowClass}>
            <RowIcon>{/iPhone|Android/i.test(s.device) ? <Smartphone strokeWidth={1.5} /> : <Laptop strokeWidth={1.5} />}</RowIcon>
            <span className="grid min-w-0 flex-1">
              <span className="strong truncate">{s.device}</span>
              <span className="text-body-small text-text-muted">
                {s.location} · {s.current ? t("thisDevice") : t("active", { when: format.when(s.lastActiveAt) })}
              </span>
            </span>
            {s.current ? (
              <Chip variant="positive" icon={<CircleCheck strokeWidth={1.5} />}>{t("current")}</Chip>
            ) : (
              <Button size="sm" variant="ghost" className="ms-auto" loading={end.isPending && end.variables === s.id} onClick={() => end.mutate(s.id, { onSuccess: () => toast(t("signedOut", { device: s.device })) })}>
                {t("signOut")}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {endingAll && (
        <ConfirmDialog
          title={t("signOutOthers")}
          body={t("signOutOthersBody", { count: others.length })}
          action={t("signOutOthers")}
          destructive
          pending={end.isPending}
          onClose={() => setEndingAll(false)}
          onConfirmed={(done, fail) =>
            end.mutate("others", {
              onSuccess: () => {
                toast(t("signedOutOthers"));
                done();
              },
              onError: fail,
            })
          }
        />
      )}
    </Card>
  );
}

/** Asks once, then confirms it's you, then runs the action. */
function ConfirmDialog({
  title, body, action, destructive, pending, error, onClose, onConfirmed,
}: { title: string; body: ReactNode; action: string; destructive?: boolean; pending: boolean; error?: string; onClose: () => void; onConfirmed: (done: () => void, fail: () => void) => void }) {
  const tc = useTranslations("common");
  const [step, setStep] = useState<"ask" | "identity">("ask");
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={title} onBack={step === "identity" ? () => setStep("ask") : undefined}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-6 pb-6 pt-4">
        {step === "ask" ? (
          <>
            <p>{body}</p>
            {error && <Alert tone="negative" title={error} />}
            <div className="grid gap-2">
              <Button variant={destructive ? "destructive" : "primary"} size="lg" onClick={() => setStep("identity")}>
                {action}
              </Button>
              <Button variant="ghost" onClick={onClose}>
                {tc("cancel")}
              </Button>
            </div>
          </>
        ) : (
          <ConfirmIdentity busy={pending} onConfirmed={() => onConfirmed(onClose, () => setStep("ask"))} />
        )}
      </div>
    </Dialog>
  );
}
