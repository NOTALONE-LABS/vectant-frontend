"use client";

import { Check, CircleDashed, FileText, Loader2, Mail, Plus, Trash2, Upload, UserRound } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";
import { useFormat } from "@/lib/i18n/format";
import { useLocale, useTranslations } from "use-intl";
import { intlLocale, type Locale } from "@/lib/i18n/config";
import { AddressDisplay } from "@/components/shared/copy";
import { ErrorState } from "@/components/shared/states";
import { Button, IconButton } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { Alert, KeyValues, Stepper } from "@/components/ui/feedback";
import { SelectField, TextField } from "@/components/ui/field";
import { Card, Chip, CodeMark, RowIcon, Skeleton } from "@/components/ui/primitives";
import { useMe } from "@/lib/api/queries";
import { useLocalePath } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import {
  useAddPerson,
  useCreateWallets,
  useApplication,
  useRemoveDocument,
  useRemovePerson,
  useSaveApplication,
  useStartIdentity,
  useSubmitApplication,
  useUploadDocument,
} from "./api";
import type { Application, ApplicationProduct, DocumentItem, PersonRole } from "./types";

const STEPS = ["business", "people", "documents", "identity", "wallets", "products", "review"] as const;
type StepKey = (typeof STEPS)[number];

const COUNTRIES = ["HK", "SG", "GB", "US", "AE"] as const;
const INDUSTRIES = ["logistics", "trade", "software", "manufacturing", "professional", "other"] as const;
const PRODUCTS: ApplicationProduct[] = ["accounts", "cards", "earn", "borrow", "trade"];
const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = ["application/pdf", "image/jpeg", "image/png"];

/** What still stops the application from being submitted, as step and message key. */
function missing(app: Application): { step: StepKey; key: string; values?: Record<string, string> }[] {
  const out: { step: StepKey; key: string; values?: Record<string, string> }[] = [];
  const b = app.business;
  if (!b.legalName.trim() || !b.registrationNumber.trim() || !b.country || !b.address.trim() || !b.incorporatedOn) out.push({ step: "business", key: "missingBusiness" });
  if (!app.people.some((p) => p.role !== "owner")) out.push({ step: "people", key: "missingDirector" });
  for (const d of app.documents) if (d.status === "missing" && d.kind !== "ownership") out.push({ step: "documents", key: "missingDocument", values: { kind: d.kind } });
  for (const p of app.people) if (p.identity === "not_started") out.push({ step: "identity", key: "missingIdentity", values: { name: p.name } });
  if (!app.wallets) out.push({ step: "wallets", key: "missingWallets" });
  if (!app.products.length) out.push({ step: "products", key: "missingProducts" });
  return out;
}

export function OnboardingWizard() {
  const t = useTranslations("onboarding");
  const router = useRouter();
  const href = useLocalePath();
  const params = useSearchParams();
  const { data: me } = useMe();
  const application = useApplication();
  const save = useSaveApplication();
  const [step, setStep] = useState<number | null>(null);
  const [direction, setDirection] = useState<"in" | "back">("in");
  const verification = me?.business.verification;

  // Resume where the user left off, unless a link asks for a particular step.
  const fromUrl = params.get("step");
  const current = step ?? (fromUrl !== null ? Math.min(Math.max(Number(fromUrl) || 0, 0), STEPS.length - 1) : (application.data?.step ?? 0));

  // Once submitted there's nothing to fill in, except when we've asked for more.
  useEffect(() => {
    if (verification && verification !== "not_started" && verification !== "action_required") router.replace(href("/onboarding/status"));
  }, [verification, router, href]);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const goTo = (next: number) => {
    setDirection(next < current ? "back" : "in");
    setStep(next);
    save.mutate({ step: next });
    requestAnimationFrame(() => {
      headingRef.current?.focus();
      window.scrollTo({ top: 0 });
    });
  };

  if (application.error) return <ErrorState error={application.error} onRetry={application.refetch} />;
  if (!application.data || !me) {
    return (
      <div className="mx-auto grid max-w-[960px] gap-6" aria-busy="true">
        <Skeleton className="h-8 w-[280px]" />
        <Skeleton className="h-[420px] w-full !rounded-xl" />
      </div>
    );
  }

  const app = application.data;
  const key = STEPS[current];
  const gaps = missing(app);

  return (
    <div className="mx-auto grid max-w-[960px] gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
      <nav aria-label={t("stepsLabel")} className="hidden lg:block">
        <ol className="sticky top-[96px] grid gap-1">
          {STEPS.map((s, i) => {
            const done = s !== "review" && i !== current && !gaps.some((g) => g.step === s);
            return (
              <li key={s}>
                <button
                  onClick={() => goTo(i)}
                  aria-current={i === current ? "step" : undefined}
                  className={cn(
                    "flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-start transition-colors duration-fast ease-standard hover:bg-surface-sunken",
                    i === current ? "strong bg-surface-sunken text-text" : "text-text-muted",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-full border text-caption",
                      i === current ? "border-accent bg-accent text-accent-foreground" : done ? "border-positive bg-positive-subtle text-positive" : "border-border-strong",
                    )}
                    aria-hidden="true"
                  >
                    {done && i !== current ? <Check className="size-[14px]" strokeWidth={2} /> : i + 1}
                  </span>
                  {t(`steps.${s}`)}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="grid min-w-0 content-start gap-6">
        <div className="grid gap-3">
          <div className="flex items-center justify-between gap-4 text-body-small text-text-muted">
            <span>{t("stepOf", { step: current + 1, total: STEPS.length })}</span>
            <SavedNote savedAt={app.savedAt} saving={save.isPending} />
          </div>
          <div className="lg:hidden">
            <Stepper step={current + 1} total={STEPS.length} label={t("stepOf", { step: current + 1, total: STEPS.length })} />
          </div>
          <h1 ref={headingRef} tabIndex={-1} className="text-h1 focus:outline-none">
            {t(`steps.${key}`)}
          </h1>
          <p className="max-w-[60ch] text-text-muted">{t(`intro.${key}`)}</p>
        </div>

        <div key={key} className={direction === "in" ? "animate-step-in" : "animate-step-back"}>
          {key === "business" && <BusinessStep app={app} />}
          {key === "people" && <PeopleStep app={app} />}
          {key === "documents" && <DocumentsStep app={app} />}
          {key === "identity" && <IdentityStep app={app} />}
          {key === "wallets" && <WalletsStep app={app} />}
          {key === "products" && <ProductsStep app={app} />}
          {key === "review" && <ReviewStep app={app} gaps={gaps} onEdit={(s) => goTo(STEPS.indexOf(s))} />}
        </div>

        {key !== "review" && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <Button variant="ghost" onClick={() => router.push(href("/home"))}>
              {t("saveExit")}
            </Button>
            <div className="flex gap-2">
              {current > 0 && <Button onClick={() => goTo(current - 1)}>{t("back")}</Button>}
              <Button variant="primary" onClick={() => goTo(current + 1)}>
                {t("continue")}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SavedNote({ savedAt, saving }: { savedAt?: string; saving: boolean }) {
  const t = useTranslations("onboarding");
  const format = useFormat();
  return (
    <span role="status" className="inline-flex items-center gap-1.5">
      {saving ? t("saving") : savedAt ? (
        <>
          <Check className="size-[14px] text-positive" strokeWidth={2} aria-hidden="true" />
          {t("saved", { time: format.time(savedAt) })}
        </>
      ) : null}
    </span>
  );
}

/* ================================================================== business details */

function BusinessStep({ app }: { app: Application }) {
  const t = useTranslations("onboarding");
  const { mutate: save } = useSaveApplication();
  const [draft, setDraft] = useState(app.business);
  const [dirty, setDirty] = useState(false);

  // Autosave a moment after typing stops.
  const unsaved = useRef<Application["business"] | null>(null);
  useEffect(() => {
    if (!dirty) return;
    unsaved.current = draft;
    const timer = setTimeout(() => {
      save({ business: draft });
      unsaved.current = null;
    }, 700);
    return () => clearTimeout(timer);
  }, [draft, dirty, save]);
  // Leaving the step saves straight away rather than dropping the last few keystrokes.
  useEffect(
    () => () => {
      if (unsaved.current) save({ business: unsaved.current });
    },
    [save],
  );

  const update = (field: keyof Application["business"]) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setDraft((d) => ({ ...d, [field]: e.target.value }));
    setDirty(true);
  };

  const required = (v: string) => (v.trim() ? undefined : t("required"));

  return (
    <Card className="grid gap-5 p-5 md:p-6">
      <TextField label={t("fields.legalName")} hint={t("fields.legalNameHint")} value={draft.legalName} onChange={update("legalName")} error={required(draft.legalName)} autoComplete="organization" />
      <TextField label={t("fields.tradingName")} optional={t("optional")} value={draft.tradingName} onChange={update("tradingName")} />
      <div className="grid gap-5 md:grid-cols-2">
        <SelectField label={t("fields.country")} value={draft.country} onChange={update("country")} options={COUNTRIES.map((c) => ({ value: c, label: t(`countries.${c}`) }))} />
        <TextField label={t("fields.registrationNumber")} value={draft.registrationNumber} onChange={update("registrationNumber")} mono error={required(draft.registrationNumber)} />
        <TextField label={t("fields.incorporatedOn")} type="date" value={draft.incorporatedOn} onChange={update("incorporatedOn")} error={required(draft.incorporatedOn)} />
        <SelectField label={t("fields.industry")} value={draft.industry} onChange={update("industry")} options={INDUSTRIES.map((c) => ({ value: c, label: t(`industries.${c}`) }))} />
      </div>
      <TextField label={t("fields.website")} optional={t("optional")} value={draft.website} onChange={update("website")} inputMode="url" />
      <TextField label={t("fields.address")} value={draft.address} onChange={update("address")} autoComplete="street-address" error={required(draft.address)} />
    </Card>
  );
}

/* ================================================================== owners and directors */

function PeopleStep({ app }: { app: Application }) {
  const t = useTranslations("onboarding");
  const add = useAddPerson();
  const remove = useRemovePerson();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "director" as PersonRole, ownership: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = t("required");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = t("invalidEmail");
    const pct = Number(form.ownership);
    if (form.role !== "director" && !(pct >= 25 && pct <= 100)) e.ownership = t("people.ownershipRange");
    setErrors(e);
    if (Object.keys(e).length) return;
    add.mutate(
      { name: form.name.trim(), email: form.email.trim(), role: form.role, ownership: form.role === "director" ? undefined : String(pct) },
      {
        onSuccess: () => {
          setAdding(false);
          setForm({ name: "", email: "", role: "director", ownership: "" });
        },
      },
    );
  };

  return (
    <div className="grid gap-4">
      <Card>
        <ul>
          {app.people.map((p) => (
            <li key={p.id} className="flex min-h-16 items-center gap-3 border-t border-border px-4 py-3 first:border-t-0 md:px-5">
              <RowIcon>
                <UserRound strokeWidth={1.5} />
              </RowIcon>
              <span className="min-w-0 flex-1">
                <span className="strong block truncate">
                  {p.name}
                  {p.isYou && <span className="font-normal text-text-muted"> · {t("people.you")}</span>}
                </span>
                <span className="block truncate text-body-small text-text-muted">
                  {[t(`people.roles.${p.role}`), p.ownership && t("people.owns", { percent: p.ownership }), p.email].filter(Boolean).join(" · ")}
                </span>
              </span>
              {!p.isYou && (
                <IconButton aria-label={t("people.remove", { name: p.name })} onClick={() => remove.mutate(p.id)} disabled={remove.isPending}>
                  <Trash2 strokeWidth={1.5} />
                </IconButton>
              )}
            </li>
          ))}
        </ul>
      </Card>

      {adding ? (
        <Card className="grid gap-5 p-5 md:p-6 animate-rise">
          <h2 className="text-h3">{t("people.addTitle")}</h2>
          <TextField label={t("people.name")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} autoFocus />
          <TextField label={t("people.email")} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} hint={t("people.emailHint")} />
          <div className="grid gap-5 md:grid-cols-2">
            <SelectField
              label={t("people.role")}
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as PersonRole })}
              options={(["director", "owner", "both"] as const).map((r) => ({ value: r, label: t(`people.roles.${r}`) }))}
            />
            {form.role !== "director" && (
              <TextField label={t("people.ownership")} inputMode="decimal" value={form.ownership} onChange={(e) => setForm({ ...form, ownership: e.target.value.replace(/[^\d.]/g, "") })} error={errors.ownership} trailing={<span className="pe-3 text-text-muted">%</span>} />
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAdding(false)}>
              {t("cancel")}
            </Button>
            <Button onClick={submit} loading={add.isPending}>
              {t("people.add")}
            </Button>
          </div>
        </Card>
      ) : (
        <Button className="justify-self-start" onClick={() => setAdding(true)}>
          <Plus strokeWidth={1.5} />
          {t("people.addTitle")}
        </Button>
      )}
      <p className="text-body-small text-text-muted">{t("people.note")}</p>
    </div>
  );
}

/* ================================================================== documents */

function DocumentsStep({ app }: { app: Application }) {
  return (
    <div className="grid gap-3">
      {app.documents.map((doc) => (
        <DocumentRow key={doc.kind} doc={doc} />
      ))}
    </div>
  );
}

function DocumentRow({ doc }: { doc: DocumentItem }) {
  const t = useTranslations("onboarding");
  const upload = useUploadDocument();
  const remove = useRemoveDocument();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [over, setOver] = useState(false);
  const optional = doc.kind === "ownership";

  const take = (file?: File) => {
    if (!file) return;
    if (!ACCEPT.includes(file.type)) return setError(t("documents.wrongType"));
    if (file.size > MAX_BYTES) return setError(t("documents.tooLarge"));
    setError(undefined);
    // Only the file's name and size reach the preview API. The real API takes the upload itself.
    upload.mutate({ kind: doc.kind, name: file.name, size: file.size });
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    take(e.dataTransfer.files[0]);
  };

  return (
    <Card
      className={cn("grid gap-3 p-4 transition-colors duration-fast ease-standard md:p-5", over && "border-accent bg-accent-subtle")}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <div className="flex flex-wrap items-center gap-3">
        <RowIcon tone={doc.file ? "accent" : "neutral"}>{doc.file ? <Check strokeWidth={1.5} /> : <FileText strokeWidth={1.5} />}</RowIcon>
        <span className="min-w-0 flex-1">
          <span className="strong block">
            {t(`documents.kinds.${doc.kind}`)}
            {optional && <span className="font-normal text-text-muted"> · {t("optional")}</span>}
          </span>
          <span className="block text-body-small text-text-muted">
            {doc.file ? `${doc.file.name} · ${formatBytes(doc.file.size)}` : t(`documents.hints.${doc.kind}`)}
          </span>
        </span>
        <input ref={input} type="file" accept={ACCEPT.join(",")} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => take(e.target.files?.[0])} />
        {doc.file ? (
          <span className="flex gap-1">
            <Button size="sm" variant="ghost" onClick={() => input.current?.click()} loading={upload.isPending}>
              {t("documents.replace")}
            </Button>
            <IconButton aria-label={t("documents.remove", { name: doc.file.name })} onClick={() => remove.mutate(doc.kind)}>
              <Trash2 strokeWidth={1.5} />
            </IconButton>
          </span>
        ) : (
          <Button size="sm" onClick={() => input.current?.click()} loading={upload.isPending}>
            <Upload strokeWidth={1.5} />
            {t("documents.upload")}
          </Button>
        )}
      </div>
      {!doc.file && <p className="hidden text-body-small text-text-muted md:block">{t("documents.drop")}</p>}
      {error && (
        <p role="alert" className="text-body-small text-negative">
          {error}
        </p>
      )}
    </Card>
  );
}

function formatBytes(n: number) {
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

/* ================================================================== identity checks */

function IdentityStep({ app }: { app: Application }) {
  const t = useTranslations("onboarding");
  const start = useStartIdentity();
  const [working, setWorking] = useState<string>();

  return (
    <Card>
      <ul>
        {app.people.map((p) => (
          <li key={p.id} className="flex min-h-16 flex-wrap items-center gap-3 border-t border-border px-4 py-3 first:border-t-0 md:px-5">
            <RowIcon tone={p.identity === "verified" ? "accent" : "neutral"}>
              {p.identity === "verified" ? <Check strokeWidth={1.5} /> : p.identity === "sent" ? <Mail strokeWidth={1.5} /> : <CircleDashed strokeWidth={1.5} />}
            </RowIcon>
            <span className="min-w-0 flex-1">
              <span className="strong block truncate">
                {p.name}
                {p.isYou && <span className="font-normal text-text-muted"> · {t("people.you")}</span>}
              </span>
              <span className="block truncate text-body-small text-text-muted">{p.isYou && p.identity === "not_started" ? t("identity.yoursHint") : p.email}</span>
            </span>
            <IdentityChip state={p.identity} />
            {p.identity !== "verified" && (
              <Button
                size="sm"
                variant={p.isYou ? "primary" : "secondary"}
                loading={start.isPending && working === p.id}
                onClick={() => {
                  setWorking(p.id);
                  start.mutate(p.id);
                }}
              >
                {p.isYou ? t("identity.startYours") : p.identity === "sent" ? t("identity.resend") : t("identity.sendLink")}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function IdentityChip({ state }: { state: "not_started" | "sent" | "verified" }) {
  const t = useTranslations("onboarding.identity.status");
  if (state === "verified") return <Chip variant="positive" icon={<Check strokeWidth={2} />}>{t(state)}</Chip>;
  if (state === "sent") return <Chip variant="info" icon={<Mail strokeWidth={1.5} />}>{t(state)}</Chip>;
  return <Chip>{t(state)}</Chip>;
}

/* ================================================================== wallets */

/** One Ethereum and one Aptos self-custody wallet, made automatically. The user only watches it happen. */
function WalletsStep({ app }: { app: Application }) {
  const t = useTranslations("onboarding.wallets");
  const create = useCreateWallets();
  const started = useRef(false);

  useEffect(() => {
    if (app.wallets || started.current) return;
    started.current = true;
    create.mutate(undefined);
  }, [app.wallets, create]);

  const chains = ["Ethereum", "Aptos"] as const;
  return (
    <div className="grid gap-4">
      <Card>
        <ul aria-live="polite">
          {chains.map((chain) => {
            const wallet = app.wallets?.find((w) => w.chain === chain);
            return (
              <li key={chain} className="flex min-h-16 flex-wrap items-center gap-3 border-t border-border px-4 py-3 first:border-t-0 md:px-5">
                <CodeMark code={chain === "Aptos" ? "APT" : "ETH"} />
                <span className="min-w-0 flex-1 basis-[200px]">
                  <span className="strong block">{t("name", { chain })}</span>
                  {wallet ? (
                    <AddressDisplay address={wallet.address} network={chain} label={t("address", { chain })} />
                  ) : (
                    <span className="block text-body-small text-text-muted">{create.isError ? t("failed") : t("creating")}</span>
                  )}
                </span>
                {wallet ? (
                  <Chip variant="positive" icon={<Check strokeWidth={2} />}>
                    {t("ready")}
                  </Chip>
                ) : (
                  <Loader2 className="size-5 animate-spin text-text-muted" strokeWidth={1.5} aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ul>
      </Card>
      {create.isError && (
        <Button className="justify-self-start" onClick={() => create.mutate(undefined)}>
          {t("retry")}
        </Button>
      )}
      <Alert tone="info" title={t("custodyTitle")}>
        {t("custodyBody")}
      </Alert>
    </div>
  );
}

/* ================================================================== products */

function ProductsStep({ app }: { app: Application }) {
  const t = useTranslations("onboarding");
  const save = useSaveApplication();
  const toggle = (p: ApplicationProduct, on: boolean) => save.mutate({ products: on ? [...app.products, p] : app.products.filter((x) => x !== p) });
  return (
    <div className="grid gap-4">
      <Card>
        <ul>
          {PRODUCTS.map((p) => (
            <li key={p} className="border-t border-border px-4 py-4 first:border-t-0 md:px-5">
              <Checkbox checked={app.products.includes(p)} onCheckedChange={(v) => toggle(p, v)} label={t(`products.${p}.title`)} hint={t(`products.${p}.detail`)} />
            </li>
          ))}
        </ul>
      </Card>
      <p className="text-body-small text-text-muted">{t("products.note")}</p>
    </div>
  );
}

/* ================================================================== review and submit */

function ReviewStep({ app, gaps, onEdit }: { app: Application; gaps: ReturnType<typeof missing>; onEdit: (s: StepKey) => void }) {
  const t = useTranslations("onboarding");
  const locale = useLocale();
  const router = useRouter();
  const href = useLocalePath();
  const submit = useSubmitApplication();
  const [confirmed, setConfirmed] = useState(false);
  const [tried, setTried] = useState(false);
  const b = app.business;

  const gapText = (g: (typeof gaps)[number]) =>
    g.key === "missingDocument" ? t("missingDocument", { document: t(`documents.kinds.${g.values!.kind as DocumentItem["kind"]}`) }) : g.key === "missingIdentity" ? t("missingIdentity", { name: g.values!.name }) : t(g.key as "missingBusiness");

  return (
    <div className="grid gap-4">
      {gaps.length > 0 && (
        <Alert tone="warning" title={t("missingCount", { count: gaps.length })}>
          <ul className="mt-1 grid gap-1">
            {gaps.map((g, i) => (
              <li key={i}>
                <button className="text-start underline underline-offset-2 hover:text-accent-text" onClick={() => onEdit(g.step)}>
                  {gapText(g)}
                </button>
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <Section title={t("steps.business")} onEdit={() => onEdit("business")}>
        <KeyValues
          items={[
            { label: t("fields.legalName"), value: b.legalName || "—" },
            { label: t("fields.country"), value: t(`countries.${b.country as (typeof COUNTRIES)[number]}`) },
            { label: t("fields.registrationNumber"), value: <span className="font-mono text-mono">{b.registrationNumber || "—"}</span> },
            { label: t("fields.incorporatedOn"), value: b.incorporatedOn ? new Intl.DateTimeFormat(intlLocale[locale as Locale], { dateStyle: "long" }).format(new Date(`${b.incorporatedOn}T12:00:00`)) : "—" },
            { label: t("fields.industry"), value: t(`industries.${b.industry as (typeof INDUSTRIES)[number]}`) },
            { label: t("fields.address"), value: b.address || "—" },
          ]}
        />
      </Section>

      <Section title={t("steps.people")} onEdit={() => onEdit("people")}>
        <ul className="grid gap-2">
          {app.people.map((p) => (
            <li key={p.id} className="flex flex-wrap justify-between gap-2">
              <span className="strong">{p.name}</span>
              <span className="text-text-muted">{[t(`people.roles.${p.role}`), p.ownership && t("people.owns", { percent: p.ownership })].filter(Boolean).join(" · ")}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t("steps.documents")} onEdit={() => onEdit("documents")}>
        <ul className="grid gap-2">
          {app.documents.map((d) => (
            <li key={d.kind} className="flex flex-wrap justify-between gap-2">
              <span>{t(`documents.kinds.${d.kind}`)}</span>
              {d.file ? <Chip variant="positive" icon={<Check strokeWidth={2} />}>{t("documents.added")}</Chip> : <Chip>{d.kind === "ownership" ? t("optional") : t("documents.notAdded")}</Chip>}
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t("steps.identity")} onEdit={() => onEdit("identity")}>
        <ul className="grid gap-2">
          {app.people.map((p) => (
            <li key={p.id} className="flex flex-wrap justify-between gap-2">
              <span>{p.name}</span>
              <IdentityChip state={p.identity} />
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t("steps.wallets")} onEdit={() => onEdit("wallets")}>
        {app.wallets ? (
          <ul className="grid gap-2">
            {app.wallets.map((w) => (
              <li key={w.chain}>
                <AddressDisplay address={w.address} network={w.chain} label={t("wallets.address", { chain: w.chain })} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-text-muted">{t("wallets.notYet")}</p>
        )}
      </Section>

      <Section title={t("steps.products")} onEdit={() => onEdit("products")}>
        <p>{app.products.map((p) => t(`products.${p}.title`)).join(" · ") || "—"}</p>
      </Section>

      <Card className="grid gap-4 p-5 md:p-6">
        <Checkbox checked={confirmed} onCheckedChange={setConfirmed} label={t("confirm")} />
        {tried && !confirmed && (
          <p role="alert" className="text-body-small text-negative">
            {t("confirmNeeded")}
          </p>
        )}
        {submit.isError && <Alert tone="negative" title={t("submitFailed")} />}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => router.push(href("/home"))}>
            {t("saveExit")}
          </Button>
          <Button
            variant="primary"
            size="lg"
            loading={submit.isPending || submit.isSuccess}
            onClick={() => {
              setTried(true);
              if (!confirmed || gaps.length) return;
              submit.mutate(undefined, { onSuccess: () => router.replace(href("/onboarding/status")) });
            }}
          >
            {t("submit")}
          </Button>
        </div>
        <p className="text-body-small text-text-muted">{t("submitNote")}</p>
      </Card>
    </div>
  );
}

function Section({ title, onEdit, children }: { title: string; onEdit: () => void; children: ReactNode }) {
  const t = useTranslations("onboarding");
  return (
    <Card className="grid gap-3 p-5 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-h3">{title}</h2>
        <Button size="sm" variant="ghost" onClick={onEdit} aria-label={t("editSection", { section: title })}>
          {t("edit")}
        </Button>
      </div>
      {children}
    </Card>
  );
}
