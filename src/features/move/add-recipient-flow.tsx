"use client";

import { Building2, Landmark, User, Wallet } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { FlowPanel } from "@/components/shared/flow-panel";
import { PickGroup } from "@/components/shared/pick";
import { ResultHeader } from "@/components/shared/result";
import { Button } from "@/components/ui/button";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { SelectField, TextField } from "@/components/ui/field";
import { Card, RowIcon } from "@/components/ui/primitives";
import { useErrorMessage } from "@/lib/api/errors";
import { useCreateRecipient, useMe, type NewRecipient } from "@/lib/api/queries";
import type { Recipient } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { StepHeading } from "./parts";
import { useMoveFlow, type MoveFlow } from "./store";

type Stage = "who" | "how" | "check" | "result";
type FieldKey = "bankName" | "routing" | "accountNumber" | "iban" | "bic" | "sortCode" | "address";

const COUNTRIES = ["US", "GB", "DE", "FR", "NL", "HK", "SG", "CN", "JP", "AU"];
const COUNTRY_CURRENCY: Record<string, string> = { US: "USD", GB: "GBP", DE: "EUR", FR: "EUR", NL: "EUR", HK: "HKD", SG: "SGD" };
const RELATIONSHIPS = ["supplier", "contractor", "employee", "customer"] as const;
const CHAIN_ASSETS: Record<string, string[]> = { Ethereum: ["USDC", "ETH"], Aptos: ["APT"] };

/** Which details each currency's local rail needs, with a light format check. Banks do the real check. */
const BANK_FIELDS: Record<string, FieldKey[]> = { USD: ["routing", "accountNumber"], EUR: ["iban", "bic"], GBP: ["sortCode", "accountNumber"] };
const PATTERNS: Partial<Record<FieldKey, Record<string, RegExp> | RegExp>> = {
  routing: /^\d{9}$/,
  accountNumber: { USD: /^\d{4,17}$/, GBP: /^\d{8}$/, default: /^[\d-]{6,24}$/ },
  iban: /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/,
  bic: /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/,
  sortCode: /^\d{6}$/,
  bankName: /^.{2,}$/,
  address: { Ethereum: /^0x[0-9a-fA-F]{40}$/, Aptos: /^0x[0-9a-fA-F]{1,64}$/ },
};
const squash = (key: FieldKey, v: string) => (key === "bankName" ? v.trim() : key === "address" ? v.trim() : v.replace(/[\s-]/g, "").toUpperCase());
const valid = (key: FieldKey, value: string, context: string) => {
  const p = PATTERNS[key];
  if (!p) return true;
  const re = p instanceof RegExp ? p : (p[context] ?? p.default ?? /.+/);
  return re.test(squash(key, value));
};

export function AddRecipientFlow({ flow }: { flow: Extract<MoveFlow, { kind: "addRecipient" }> }) {
  const t = useTranslations("move.addRecipient");
  const tm = useTranslations("move");
  const tc = useTranslations("common");
  const format = useFormat();
  const errorMessage = useErrorMessage();
  const { close, open } = useMoveFlow();
  const { data: me } = useMe();
  const create = useCreateRecipient();

  const [stage, setStage] = useState<Stage>("who");
  const [type, setType] = useState<Recipient["type"]>("business");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("HK");
  const [relationship, setRelationship] = useState<NonNullable<Recipient["relationship"]>>("supplier");
  const [kind, setKind] = useState<"bank" | "wallet">("bank");
  const [currency, setCurrency] = useState(COUNTRY_CURRENCY.HK);
  const [chain, setChain] = useState("Ethereum");
  const [asset, setAsset] = useState("USDC");
  const [values, setValues] = useState<Partial<Record<FieldKey, string>>>({});
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [created, setCreated] = useState<Recipient | null>(null);

  const regionName = new Intl.DisplayNames([format.locale], { type: "region" });
  const currencies = me?.capabilities.currencies ?? ["USD", "HKD", "EUR", "SGD", "GBP"];
  const chains = me?.capabilities.chains ?? ["Ethereum", "Aptos"];
  const fields: FieldKey[] = kind === "wallet" ? ["address"] : BANK_FIELDS[currency] ?? ["bankName", "accountNumber"];
  const context = kind === "wallet" ? chain : currency;
  const fieldError = (key: FieldKey) => {
    const v = values[key] ?? "";
    if (!touched.has(key)) return undefined;
    if (!v.trim()) return t("required");
    return valid(key, v, context) ? undefined : t("fieldError");
  };

  const nameOk = name.trim().length >= 2;
  const emailOk = !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const methodOk = fields.every((k) => (values[k] ?? "").trim() && valid(k, values[k] ?? "", context));

  const labelFor = (k: FieldKey) => t(`fields.${k}`);
  const detailRows = fields.map((k) => ({ label: labelFor(k), value: squash(k, values[k] ?? "") }));

  const save = () => {
    const body: NewRecipient = {
      name: name.trim(),
      type,
      relationship,
      email: email.trim() || undefined,
      country,
      methods: [
        kind === "wallet"
          ? { kind: "wallet", currency: asset, chain, details: [{ label: tc("network"), value: chain }, ...detailRows] }
          : { kind: "bank", currency, country, details: detailRows },
      ],
    };
    create.mutate(body, {
      onSuccess: (r) => {
        setCreated(r);
        setStage("result");
      },
    });
  };

  let body: React.ReactNode = null;
  let footer: React.ReactNode = null;
  let back: Stage | undefined;
  const step = { who: 1, how: 2, check: 3, result: undefined }[stage];

  if (stage === "who") {
    body = (
      <>
        <StepHeading>{t("whoTitle")}</StepHeading>
        <PickGroup
          label={t("whoTitle")}
          value={type}
          onChange={(v) => {
            setType(v);
            setRelationship(v === "business" ? "supplier" : "contractor");
          }}
          options={[
            { value: "business", title: t("business"), detail: t("businessHint"), lead: <RowIcon><Building2 strokeWidth={1.5} /></RowIcon> },
            { value: "individual", title: t("individual"), detail: t("individualHint"), lead: <RowIcon><User strokeWidth={1.5} /></RowIcon> },
          ]}
        />
        <TextField
          label={t("name")}
          value={name}
          autoComplete="off"
          onChange={(e) => setName(e.target.value)}
          onBlur={() => setTouched((s) => new Set(s).add("name"))}
          hint={type === "business" ? t("nameBusinessHint") : t("namePersonHint")}
          error={touched.has("name") && !nameOk ? t("nameError") : undefined}
        />
        <SelectField
          label={t("country")}
          value={country}
          onChange={(e) => {
            setCountry(e.target.value);
            const c = COUNTRY_CURRENCY[e.target.value];
            if (c && currencies.includes(c)) setCurrency(c);
          }}
          options={COUNTRIES.map((c) => ({ value: c, label: regionName.of(c) ?? c }))}
        />
        <SelectField
          label={t("relationship")}
          value={relationship}
          onChange={(e) => setRelationship(e.target.value as typeof relationship)}
          options={RELATIONSHIPS.map((r) => ({ value: r, label: t(`relationships.${r}`) }))}
        />
        <TextField
          label={t("email")}
          optional={tc("optional")}
          type="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setTouched((s) => new Set(s).add("email"))}
          hint={t("emailHint")}
          error={touched.has("email") && !emailOk ? t("emailError") : undefined}
        />
      </>
    );
    footer = (
      <Button variant="primary" size="lg" disabled={!nameOk || !emailOk} onClick={() => setStage("how")}>
        {tc("continue")}
      </Button>
    );
  } else if (stage === "how") {
    back = "who";
    body = (
      <>
        <StepHeading>{t("howTitle")}</StepHeading>
        <PickGroup
          label={t("howTitle")}
          value={kind}
          onChange={(v) => {
            setKind(v);
            setTouched(new Set());
          }}
          options={[
            { value: "bank", title: t("bank"), detail: t("bankHint"), lead: <RowIcon><Landmark strokeWidth={1.5} /></RowIcon> },
            { value: "wallet", title: t("wallet"), detail: t("walletHint"), lead: <RowIcon><Wallet strokeWidth={1.5} /></RowIcon> },
          ]}
        />
        {kind === "bank" ? (
          <SelectField label={t("currency")} value={currency} onChange={(e) => setCurrency(e.target.value)} options={currencies.map((c) => ({ value: c, label: c }))} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={t("network")}
              value={chain}
              onChange={(e) => {
                setChain(e.target.value);
                setAsset(CHAIN_ASSETS[e.target.value]?.[0] ?? "USDC");
              }}
              options={chains.map((c) => ({ value: c, label: c }))}
            />
            <SelectField label={t("asset")} value={asset} onChange={(e) => setAsset(e.target.value)} options={(CHAIN_ASSETS[chain] ?? ["USDC"]).map((a) => ({ value: a, label: a }))} />
          </div>
        )}
        {fields.map((k) => (
          <TextField
            key={`${kind}-${context}-${k}`}
            label={labelFor(k)}
            mono={k !== "bankName"}
            autoComplete="off"
            spellCheck={false}
            value={values[k] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
            onBlur={() => setTouched((s) => new Set(s).add(k))}
            error={fieldError(k)}
          />
        ))}
        {kind === "wallet" && (
          <Alert tone="warning" title={tm("send.cryptoTitle")}>
            {tm("send.cryptoBody")}
          </Alert>
        )}
      </>
    );
    footer = (
      <Button variant="primary" size="lg" disabled={!methodOk} onClick={() => setStage("check")}>
        {tc("review")}
      </Button>
    );
  } else if (stage === "check") {
    back = "how";
    body = (
      <>
        <StepHeading>{t("checkTitle")}</StepHeading>
        <Card className="p-4">
          <KeyValues
            items={[
              { label: t("name"), value: name.trim() },
              { label: t("country"), value: regionName.of(country) ?? country },
              { label: t("relationship"), value: t(`relationships.${relationship}`) },
              ...(email.trim() ? [{ label: t("email"), value: email.trim() }] : []),
              kind === "wallet" ? { label: t("network"), value: `${asset} · ${chain}` } : { label: t("currency"), value: currency },
              ...detailRows.map((r) => ({ label: r.label, value: <span className="font-mono text-mono">{r.value}</span> })),
            ]}
          />
        </Card>
        <p className="text-body-small text-text-muted">{t("checkBody")}</p>
        {create.isError && <Alert tone="negative" title={tm("send.errorTitle")}>{errorMessage(create.error)}</Alert>}
      </>
    );
    footer = (
      <Button variant="primary" size="lg" loading={create.isPending} onClick={save}>
        {t("save")}
      </Button>
    );
  } else if (created) {
    body = (
      <ResultHeader tone="success" title={t("addedTitle")}>
        {t("addedBody", { name: created.name })}
      </ResultHeader>
    );
    footer = (
      <>
        <Button size="lg" onClick={close}>
          {tc("done")}
        </Button>
        <Button variant="primary" size="lg" onClick={() => open({ kind: "send", recipientId: created.id })}>
          {flow.thenSend ? t("backToSend") : t("sendNow", { name: created.name })}
        </Button>
      </>
    );
  }

  return (
    <FlowPanel open onOpenChange={(o) => !o && close()} title={t("title")} step={step} steps={3} stepKey={stage} onBack={back && !create.isPending ? () => setStage(back) : undefined} footer={footer}>
      {body}
    </FlowPanel>
  );
}
