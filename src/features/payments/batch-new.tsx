"use client";

import Decimal from "decimal.js";
import { Download, FileUp, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type DragEvent } from "react";
import { useTranslations } from "use-intl";
import { cleanAmount } from "@/components/shared/amount-input";
import { ConfirmIdentity } from "@/components/shared/confirm-identity";
import { RestrictedState } from "@/components/shared/states";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert, KeyValues, Stepper } from "@/components/ui/feedback";
import { FilterSelect, inputClass, TextField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page";
import { Card, CardHeader } from "@/components/ui/primitives";
import { openMoveFlow } from "@/features/move/store";
import { useAccess } from "@/lib/access";
import { useErrorMessage } from "@/lib/api/errors";
import { useCashAccounts, useMe, useRates, useRecipients } from "@/lib/api/queries";
import type { CashAccount, Recipient } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import type { Money } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useCreateBatch } from "./api";
import { parseCsv, toCsv } from "./csv";
import { download } from "./shared";

interface Draft {
  key: string;
  recipientId: string;
  /** What the file said, kept to explain a row that matched nobody. */
  given?: string;
  amount: string;
  currency: string;
  reference: string;
}

type RowError = "recipient" | "unknown" | "amount" | "currency";

const APPROVAL_THRESHOLD_USD = 10000;
let seq = 0;
const key = () => `row-${++seq}`;

/** Finds a recipient by id, exact name or email, ignoring case. */
function match(recipients: Recipient[], value: string) {
  const v = value.trim().toLowerCase();
  if (!v) return undefined;
  return recipients.find((r) => r.id.toLowerCase() === v || r.name.toLowerCase() === v || r.email?.toLowerCase() === v);
}

export function BatchNew() {
  const t = useTranslations("payments.batch.builder");
  const tb = useTranslations("payments.batch");
  const href = useLocalePath();
  const router = useRouter();
  const format = useFormat();
  const errorMessage = useErrorMessage();
  const { ready, can } = useAccess();
  const { data: me } = useMe();
  const recipients = useRecipients();
  const accounts = useCashAccounts();
  const rates = useRates();
  const create = useCreateBatch();
  const fileId = useId();

  const [step, setStep] = useState(1);
  const [rows, setRows] = useState<Draft[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [name, setName] = useState("");
  const [confirming, setConfirming] = useState(false);

  if (ready && !can("payments.initiate")) return <RestrictedState />;

  const people = recipients.data?.items ?? [];
  const cash = (accounts.data?.items ?? []).filter((a) => a.status === "active");
  const currencies = [...new Set(cash.map((a) => a.currency))];
  const defaultCurrency = currencies[0] ?? "USD";
  const accountFor = (currency: string): CashAccount | undefined => cash.find((a) => a.currency === currency);

  const blank = (): Draft => ({ key: key(), recipientId: "", amount: "", currency: defaultCurrency, reference: "" });

  const errorsOf = (r: Draft): RowError[] => {
    const e: RowError[] = [];
    if (!r.recipientId) e.push(r.given ? "unknown" : "recipient");
    if (!(Number(r.amount) > 0)) e.push("amount");
    if (!accountFor(r.currency)) e.push("currency");
    return e;
  };
  const invalid = rows.filter((r) => errorsOf(r).length > 0).length;

  const totals = (() => {
    const map = new Map<string, Decimal>();
    for (const r of rows) if (Number(r.amount) > 0) map.set(r.currency, (map.get(r.currency) ?? new Decimal(0)).plus(r.amount));
    return [...map].map(([asset, sum]) => ({ asset, amount: sum.toString() }) as Money);
  })();
  const over = totals.filter((m) => {
    const a = accountFor(m.asset);
    return a && new Decimal(m.amount).gt(a.balance.amount);
  });
  const usd = totals.reduce((sum, m) => sum.plus(new Decimal(m.amount).mul(rates.data?.[m.asset] ?? 1)), new Decimal(0));
  const needsApproval = usd.gt(APPROVAL_THRESHOLD_USD) && me?.user.role !== "owner";

  const update = (k: string, patch: Partial<Draft>) => setRows((rs) => rs.map((r) => (r.key === k ? { ...r, ...patch } : r)));

  const readFile = async (file: File) => {
    setFileError(null);
    if (!/\.csv$/i.test(file.name) && file.type !== "text/csv") return setFileError(t("notCsv"));
    if (file.size > 1_000_000) return setFileError(t("tooBig"));
    const table = parseCsv(await file.text());
    const header = table[0]?.map((h) => h.toLowerCase());
    const body = header && header.includes("amount") ? table.slice(1) : table;
    const col = (h: string, fallback: number) => (header?.includes(h) ? header.indexOf(h) : fallback);
    const [ci, ai, ki, ri] = [col("recipient", 0), col("amount", 1), col("currency", 2), col("reference", 3)];
    if (!body.length) return setFileError(t("emptyFile"));
    if (body.length > 500) return setFileError(t("tooMany"));
    setRows(
      body.map((cells) => {
        const who = cells[ci] ?? "";
        const currency = (cells[ki] ?? "").toUpperCase() || defaultCurrency;
        return {
          key: key(),
          recipientId: match(people, who)?.id ?? "",
          given: who || undefined,
          amount: cleanAmount((cells[ai] ?? "").replace(/,/g, ""), currency),
          currency,
          reference: (cells[ri] ?? "").slice(0, 35),
        };
      }),
    );
    setStep(2);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) readFile(file);
  };

  const template = () =>
    download(
      "vectant-batch-template.csv",
      toCsv([
        ["recipient", "amount", "currency", "reference"],
        ...people.slice(0, 2).map((r) => [r.name, "1000.00", r.methods[0]?.currency && currencies.includes(r.methods[0].currency) ? r.methods[0].currency : defaultCurrency, "INV-001"]),
      ]),
      "text/csv;charset=utf-8",
    );

  const submit = () =>
    create.mutate(
      {
        name: name.trim() || t("defaultName", { date: format.day(new Date().toISOString()) }),
        rows: rows.map((r) => ({ recipientId: r.recipientId, amount: { amount: r.amount, asset: r.currency }, reference: r.reference || undefined })),
      },
      { onSuccess: (batch) => router.push(href(`/payments/batch/${batch.id}`)) },
    );

  const stepTitles = [t("step1"), t("step2"), t("step3")];
  const currencyOptions = currencies.map((c) => ({ value: c, label: c }));
  const recipientOptions = [{ value: "", label: t("chooseRecipient") }, ...people.map((r) => ({ value: r.id, label: r.name }))];

  return (
    <>
      <PageHeader title={t("title")} back={{ href: "/payments/batch", label: tb("back") }} />

      <div className="grid gap-2">
        <Stepper step={step} total={3} label={`${stepTitles[step - 1]} · ${step}/3`} />
        <p className="text-body-small text-text-muted">
          {step}/3 · <span className="strong text-text">{stepTitles[step - 1]}</span>
        </p>
      </div>

      {step === 1 && (
        <Card className="grid gap-5 p-5 md:p-6">
          <label
            htmlFor={fileId}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn(
              "grid cursor-pointer justify-items-center gap-2 rounded-xl border-2 border-dashed border-border-strong px-6 py-10 text-center transition-colors duration-fast",
              dragging ? "border-accent bg-accent-subtle" : "hover:bg-surface-sunken",
            )}
          >
            <span className="grid size-12 place-items-center rounded-full bg-accent-subtle text-accent-text">
              <FileUp className="size-6" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className="strong">{t("drop")}</span>
            <span className="max-w-[48ch] text-body-small text-text-muted">{t("dropHint")}</span>
            <input id={fileId} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])} />
          </label>
          {fileError && <Alert tone="negative" title={fileError} />}
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={template} disabled={!recipients.data}>
              <Download strokeWidth={1.5} />
              {t("template")}
            </Button>
            <Button
              variant="ghost"
              disabled={!accounts.data}
              onClick={() => {
                setRows([blank()]);
                setStep(2);
              }}
            >
              <Plus strokeWidth={1.5} />
              {t("byHand")}
            </Button>
          </div>
          <p className="text-body-small text-text-muted">{t("format")}</p>
        </Card>
      )}

      {step === 2 && (
        <>
          <Card>
            <CardHeader title={t("checkTitle", { count: rows.length })}>
              {invalid > 0 && <span className="text-body-small text-negative">{t("toFix", { count: invalid })}</span>}
            </CardHeader>
            <div className="hidden grid-cols-[minmax(0,2fr)_96px_minmax(0,1.2fr)_minmax(0,1.2fr)_40px] gap-2 border-b border-border px-6 pb-2 text-caption text-text-muted lg:grid">
              <span>{t("colRecipient")}</span>
              <span>{t("colCurrency")}</span>
              <span>{t("colAmount")}</span>
              <span>{t("colReference")}</span>
              <span />
            </div>
            <ol>
              {rows.map((r, i) => {
                const errs = errorsOf(r);
                return (
                  <li key={r.key} className={cn("grid gap-2 border-b border-border px-4 py-3 last:border-b-0 md:px-6", errs.length > 0 && "shadow-[inset_3px_0_0_var(--color-negative-solid)]")}>
                    <div className="grid grid-cols-[96px_minmax(0,1fr)_40px] gap-2 lg:grid-cols-[minmax(0,2fr)_96px_minmax(0,1.2fr)_minmax(0,1.2fr)_40px]">
                      <FilterSelect
                        label={t("rowRecipient", { n: i + 1 })}
                        value={r.recipientId}
                        onChange={(e) => update(r.key, { recipientId: e.target.value })}
                        options={recipientOptions}
                        className="col-span-3 lg:col-span-1"
                        aria-invalid={errs.includes("recipient") || errs.includes("unknown") || undefined}
                      />
                      <FilterSelect
                        label={t("rowCurrency", { n: i + 1 })}
                        value={currencies.includes(r.currency) ? r.currency : ""}
                        onChange={(e) => update(r.key, { currency: e.target.value, amount: cleanAmount(r.amount, e.target.value) })}
                        options={currencies.includes(r.currency) ? currencyOptions : [{ value: "", label: r.currency }, ...currencyOptions]}
                        aria-invalid={errs.includes("currency") || undefined}
                      />
                      <input
                        inputMode="decimal"
                        value={r.amount}
                        placeholder="0.00"
                        aria-label={t("rowAmount", { n: i + 1 })}
                        aria-invalid={errs.includes("amount") || undefined}
                        onChange={(e) => update(r.key, { amount: cleanAmount(e.target.value, r.currency) })}
                        className={cn(inputClass, "num col-span-2 h-[36px] border-border text-end text-body-small lg:col-span-1")}
                      />
                      <input
                        value={r.reference}
                        maxLength={35}
                        placeholder={t("referencePlaceholder")}
                        aria-label={t("rowReference", { n: i + 1 })}
                        onChange={(e) => update(r.key, { reference: e.target.value })}
                        className={cn(inputClass, "col-span-2 h-[36px] border-border text-body-small lg:col-span-1")}
                      />
                      <IconButton
                        size="sm"
                        aria-label={t("remove", { n: i + 1 })}
                        onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                        className="justify-self-end"
                      >
                        <Trash2 strokeWidth={1.5} />
                      </IconButton>
                    </div>
                    {errs.length > 0 && (
                      <ul className="grid gap-0.5 text-body-small text-negative">
                        {errs.map((e) => (
                          <li key={e}>{e === "unknown" ? t("errUnknown", { name: r.given ?? "" }) : e === "currency" ? t("errCurrency", { currency: r.currency }) : t(`err.${e}`)}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ol>
            <div className="flex flex-wrap gap-2 border-t border-border p-3 md:px-6">
              <Button variant="ghost" size="sm" onClick={() => setRows((rs) => [...rs, blank()])}>
                <Plus strokeWidth={1.5} />
                {t("addRow")}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => openMoveFlow({ kind: "addRecipient" })}>
                {t("newRecipient")}
              </Button>
            </div>
          </Card>

          <Totals totals={totals} accountFor={accountFor} />

          <div className="flex flex-wrap justify-between gap-2">
            <Button onClick={() => setStep(1)}>{t("startOver")}</Button>
            <Button variant="primary" disabled={rows.length === 0 || invalid > 0 || over.length > 0} onClick={() => setStep(3)}>
              {t("toReview")}
            </Button>
          </div>
        </>
      )}

      {step === 3 && (
        <Card className="grid gap-5 p-5 md:p-6">
          <TextField label={t("name")} value={name} maxLength={60} placeholder={t("defaultName", { date: format.day(new Date().toISOString()) })} onChange={(e) => setName(e.target.value)} />
          <p className="text-body">
            {t("sentence", { count: rows.length, amount: totals.map((m) => format.money(m)).join(" + ") })}
          </p>
          <KeyValues
            items={[
              { label: t("paymentsLabel"), value: rows.length },
              ...totals.map((m) => ({ label: t("fromAccount", { currency: m.asset }), value: `${format.money(m)} · ${accountFor(m.asset)?.name ?? ""}` })),
            ]}
          />
          {needsApproval ? (
            <Alert title={t("approvalTitle")}>{t("approvalBody")}</Alert>
          ) : (
            <Alert title={t("directTitle")}>{t("directBody")}</Alert>
          )}
          <div className="flex flex-wrap justify-between gap-2">
            <Button onClick={() => setStep(2)}>{t("backToCheck")}</Button>
            <Button variant="primary" size="lg" onClick={() => setConfirming(true)}>
              {needsApproval ? t("sendForApproval") : t("pay", { count: rows.length })}
            </Button>
          </div>
        </Card>
      )}

      <Dialog open={confirming} onOpenChange={(open) => !create.isPending && setConfirming(open)} title={t("confirmTitle")}>
        <div className="grid gap-4 p-5 pt-3">
          {create.error && <Alert tone="negative" title={errorMessage(create.error)} />}
          <ConfirmIdentity busy={create.isPending} onConfirmed={submit} />
        </div>
      </Dialog>
    </>
  );
}

function Totals({ totals, accountFor }: { totals: Money[]; accountFor: (c: string) => CashAccount | undefined }) {
  const t = useTranslations("payments.batch.builder");
  const format = useFormat();
  if (!totals.length) return null;
  return (
    <Card>
      <CardHeader title={t("totals")} />
      <ul className="grid gap-3 px-4 pb-5 md:px-6">
        {totals.map((m) => {
          const account = accountFor(m.asset);
          const short = account && new Decimal(m.amount).gt(account.balance.amount);
          return (
            <li key={m.asset} className="flex items-center justify-between gap-3 text-body-small">
              <span className="min-w-0">
                <span className="strong block">{account?.name ?? m.asset}</span>
                <span className={cn("block", short ? "text-negative" : "text-text-muted")}>
                  {account ? (short ? t("short", { amount: format.money(account.balance) }) : t("available", { amount: format.money(account.balance) })) : null}
                </span>
              </span>
              <span className="num strong">{format.money(m)}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
