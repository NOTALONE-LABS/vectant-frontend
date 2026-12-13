"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { AddressDisplay } from "@/components/shared/copy";
import { FlowPanel } from "@/components/shared/flow-panel";
import { PickGroup } from "@/components/shared/pick";
import { ResultHeader } from "@/components/shared/result";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { TextField } from "@/components/ui/field";
import { CodeMark, Skeleton } from "@/components/ui/primitives";
import { useErrorMessage } from "@/lib/api/errors";
import { useCreateWallet, useOpenAccount, useWallets } from "@/lib/api/queries";
import type { CashAccount, Wallet } from "@/lib/api/types";
import { useLocalePath } from "@/lib/i18n/navigation";
import { REGIONS, regionOf, useAccountProducts, type AccountProduct } from "./api";

/* ================================================================== open a cash account */

export function OpenAccountFlow({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations("accounts.openFlow");
  const tc = useTranslations("common");
  const router = useRouter();
  const href = useLocalePath();
  const errorMessage = useErrorMessage();
  const products = useAccountProducts(open);
  const openAccount = useOpenAccount();
  const [step, setStep] = useState<"choose" | "review" | "done">("choose");
  const [currency, setCurrency] = useState<string>();
  const [created, setCreated] = useState<CashAccount>();

  const list: AccountProduct[] = (Array.isArray(products.data) ? products.data : products.data?.items ?? []).filter((p) => p.available && !p.opened);
  const chosen = list.find((p) => p.currency === currency);

  const close = (o: boolean) => {
    onOpenChange(o);
    if (!o) {
      setStep("choose");
      setCurrency(undefined);
      setCreated(undefined);
      openAccount.reset();
    }
  };

  const footer =
    step === "choose" ? (
      <Button variant="primary" size="lg" className="w-full" disabled={!chosen} onClick={() => setStep("review")}>
        {tc("continue")}
      </Button>
    ) : step === "review" ? (
      <Button
        variant="primary"
        size="lg"
        className="w-full"
        loading={openAccount.isPending}
        onClick={() =>
          openAccount.mutate(
            { currency: currency! },
            {
              onSuccess: (account) => {
                setCreated(account);
                setStep("done");
              },
            },
          )
        }
      >
        {t("submit")}
      </Button>
    ) : (
      <div className="grid gap-2">
        {created && (
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => {
              close(false);
              router.push(href(`/accounts/cash/${created.id}`));
            }}
          >
            {t("view")}
          </Button>
        )}
        <Button variant="ghost" className="w-full" onClick={() => close(false)}>
          {tc("done")}
        </Button>
      </div>
    );

  return (
    <FlowPanel
      open={open}
      onOpenChange={close}
      title={t("title")}
      step={step === "done" ? undefined : step === "choose" ? 1 : 2}
      steps={2}
      stepKey={step}
      onBack={step === "review" ? () => setStep("choose") : undefined}
      footer={footer}
    >
      {step === "choose" &&
        (products.error ? (
          <ErrorState error={products.error} onRetry={products.refetch} />
        ) : !products.data ? (
          <div className="grid gap-2" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full !rounded-lg" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <p className="text-text-muted">{t("allOpen")}</p>
        ) : (
          <div className="grid gap-5">
            <p className="text-text-muted">{t("chooseBody")}</p>
            {REGIONS.map((region) => {
              const options = list.filter((p) => regionOf(p.currency) === region);
              if (!options.length) return null;
              return (
                <section key={region} className="grid gap-2">
                  <h3 className="text-caption font-semibold text-text-muted">{t(`regions.${region}`)}</h3>
                  <PickGroup
                    label={t(`regions.${region}`)}
                    value={currency}
                    onChange={setCurrency}
                    options={options.map((p) => ({
                      value: p.currency,
                      lead: <CodeMark code={p.jurisdiction.code} />,
                      title: `${p.currency} · ${p.jurisdiction.name}`,
                      detail: p.rails.map((r) => r.name).join(" · "),
                    }))}
                  />
                </section>
              );
            })}
          </div>
        ))}

      {step === "review" && chosen && (
        <div className="grid gap-5">
          <div className="flex items-center gap-3">
            <CodeMark code={chosen.jurisdiction.code} />
            <div>
              <p className="strong">{t("accountName", { currency: chosen.currency })}</p>
              <p className="text-body-small text-text-muted">{chosen.jurisdiction.name}</p>
            </div>
          </div>
          <KeyValues
            items={[
              { label: t("heldIn"), value: chosen.jurisdiction.name },
              ...chosen.rails.map((r) => ({ label: r.name, value: r.fields.join(", ") })),
              { label: t("ready"), value: chosen.eta ?? t("readyDefault") },
              { label: t("cost"), value: t("free") },
            ]}
          />
          <p className="text-body-small text-text-muted">{t("namedNote")}</p>
          {openAccount.isError && <Alert tone="negative" title={errorMessage(openAccount.error)} />}
        </div>
      )}

      {step === "done" && created && (
        <ResultHeader tone={created.status === "pending" ? "pending" : "success"} title={t("doneTitle", { currency: created.currency })}>
          {t("doneBody")}
        </ResultHeader>
      )}
    </FlowPanel>
  );
}

/* ================================================================== add a wallet */

const CHAINS = ["Ethereum", "Aptos"] as const;
type Chain = (typeof CHAINS)[number];

export function AddWalletFlow({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations("accounts.walletFlow");
  const tc = useTranslations("common");
  const router = useRouter();
  const href = useLocalePath();
  const errorMessage = useErrorMessage();
  const wallets = useWallets();
  const create = useCreateWallet();
  const [step, setStep] = useState<"chain" | "name" | "done">("chain");
  const [chain, setChain] = useState<Chain>();
  const [name, setName] = useState("");
  const [created, setCreated] = useState<Wallet>();

  const defaultName = (c: Chain) => {
    const count = wallets.data?.items.filter((w) => w.chain === c).length ?? 0;
    return t("defaultName", { chain: c, n: count + 1 });
  };

  const close = (o: boolean) => {
    onOpenChange(o);
    if (!o) {
      setStep("chain");
      setChain(undefined);
      setName("");
      setCreated(undefined);
      create.reset();
    }
  };

  const footer =
    step === "chain" ? (
      <Button
        variant="primary"
        size="lg"
        className="w-full"
        disabled={!chain}
        onClick={() => {
          setName(defaultName(chain!));
          setStep("name");
        }}
      >
        {tc("continue")}
      </Button>
    ) : step === "name" ? (
      <Button
        variant="primary"
        size="lg"
        className="w-full"
        disabled={!name.trim()}
        loading={create.isPending}
        onClick={() =>
          create.mutate(
            { chain: chain!, name: name.trim() },
            {
              onSuccess: (wallet) => {
                setCreated(wallet);
                setStep("done");
              },
            },
          )
        }
      >
        {t("submit")}
      </Button>
    ) : (
      <div className="grid gap-2">
        {created && (
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => {
              close(false);
              router.push(href(`/accounts/wallets/${created.id}`));
            }}
          >
            {t("view")}
          </Button>
        )}
        <Button variant="ghost" className="w-full" onClick={() => close(false)}>
          {tc("done")}
        </Button>
      </div>
    );

  return (
    <FlowPanel
      open={open}
      onOpenChange={close}
      title={t("title")}
      step={step === "done" ? undefined : step === "chain" ? 1 : 2}
      steps={2}
      stepKey={step}
      tall={false}
      onBack={step === "name" ? () => setStep("chain") : undefined}
      footer={footer}
    >
      {step === "chain" && (
        <div className="grid gap-4">
          <p className="text-text-muted">{t("chooseBody")}</p>
          <PickGroup
            label={t("chooseLabel")}
            value={chain}
            onChange={setChain}
            options={CHAINS.map((c) => ({
              value: c,
              lead: <CodeMark code={c === "Aptos" ? "APT" : "ETH"} />,
              title: c,
              detail: t(`chains.${c}`),
            }))}
          />
        </div>
      )}

      {step === "name" && chain && (
        <div className="grid gap-5">
          <TextField label={t("nameLabel")} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoFocus hint={t("nameHint")} />
          <Alert tone="info" title={t("custodyTitle")}>
            {t("custodyBody")}
          </Alert>
          {create.isError && <Alert tone="negative" title={errorMessage(create.error)} />}
        </div>
      )}

      {step === "done" && created && (
        <div className="grid gap-5">
          <ResultHeader tone="success" title={t("doneTitle")}>
            {t("doneBody", { chain: created.chain })}
          </ResultHeader>
          <div className="flex justify-center">
            <AddressDisplay address={created.address} network={created.chain} label={t("address")} />
          </div>
        </div>
      )}
    </FlowPanel>
  );
}
