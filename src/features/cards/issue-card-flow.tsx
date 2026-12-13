"use client";

import { CreditCard, Plus, Smartphone } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { FlowPanel } from "@/components/shared/flow-panel";
import { PickGroup } from "@/components/shared/pick";
import { ResultHeader } from "@/components/shared/result";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { TextField } from "@/components/ui/field";
import { Avatar, CodeMark, RowIcon, Skeleton } from "@/components/ui/primitives";
import { useAccess } from "@/lib/access";
import { useErrorMessage } from "@/lib/api/errors";
import { useHoldings, useMembers } from "@/lib/api/queries";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { initials } from "@/lib/utils";
import { useIssueCard } from "./api";
import { LimitFields, limitsProblem } from "./limits";
import { PayCardFace } from "./pay-card";
import type { CardType, PayCard } from "./types";

interface Draft {
  step: 1 | 2 | 3 | 4;
  holderId?: string;
  type: CardType;
  label: string;
  address?: string;
  holdingId: string;
  monthly: string;
  perPayment: string;
}

const START: Draft = { step: 1, type: "virtual", label: "", holdingId: "w_eth:USDC", monthly: "2000", perPayment: "1000" };

/**
 * Issue a card: holder, type, funding, limits, then the new card.
 * Closing before the end keeps the draft, so reopening picks up where you left off.
 */
export function IssueCardFlow({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations("cards.issueFlow");
  const tc = useTranslations("common");
  const router = useRouter();
  const href = useLocalePath();
  const errorMessage = useErrorMessage();
  const issue = useIssueCard();
  const [draft, setDraft] = useState<Draft>(START);
  const [issued, setIssued] = useState<PayCard | null>(null);
  const update = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  const members = useMembers();
  const holder = members.data?.items.find((m) => m.id === draft.holderId);

  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next && issued) {
      // A finished flow starts fresh next time.
      setIssued(null);
      setDraft(START);
      issue.reset();
    }
  };

  const submit = () =>
    issue.mutate(
      {
        holderId: draft.holderId!, type: draft.type, holdingId: draft.holdingId, monthlyLimit: draft.monthly, perPaymentLimit: draft.perPayment,
        label: draft.label || undefined, address: draft.type === "physical" ? draft.address : undefined,
      },
      { onSuccess: setIssued },
    );

  if (issued) {
    return (
      <FlowPanel
        open={open}
        onOpenChange={close}
        title={t("title")}
        stepKey="result"
        tall={false}
        footer={
          <>
            <Button size="lg" onClick={() => close(false)}>
              {tc("done")}
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={() => {
                router.push(href(`/cards/${issued.id}`));
                close(false);
              }}
            >
              {t("viewCard")}
            </Button>
          </>
        }
      >
        <PayCardFace holder={issued.holder.name} type="virtual" last4={issued.last4} expiry={issued.expiry} className="mx-auto max-w-[340px]" />
        <ResultHeader tone="success" title={t("issued")}>
          {issued.type === "physical" ? t("issuedPhysical", { name: issued.holder.name }) : t("issuedVirtual", { name: issued.holder.name })}
        </ResultHeader>
      </FlowPanel>
    );
  }

  const step = draft.step;
  const canContinue = step === 1 ? Boolean(draft.holderId) : step === 2 ? draft.type === "virtual" || Boolean(draft.address?.trim()) : step === 3 ? Boolean(draft.holdingId) : limitsProblem(draft.monthly, draft.perPayment) === null;

  return (
    <FlowPanel
      open={open}
      onOpenChange={close}
      title={t("title")}
      step={step}
      steps={4}
      stepKey={step}
      onBack={step > 1 ? () => update({ step: (step - 1) as Draft["step"] }) : undefined}
      footer={
        step < 4 ? (
          <Button variant="primary" size="lg" disabled={!canContinue} onClick={() => update({ step: (step + 1) as Draft["step"] })}>
            {tc("continue")}
          </Button>
        ) : (
          <Button variant="primary" size="lg" disabled={!canContinue} loading={issue.isPending} onClick={submit}>
            {t("submit")}
          </Button>
        )
      }
    >
      {step === 1 && <HolderStep value={draft.holderId} onChange={(holderId) => update({ holderId })} />}
      {step === 2 && <TypeStep draft={draft} update={update} />}
      {step === 3 && <FundingStep value={draft.holdingId} onChange={(holdingId) => update({ holdingId })} />}
      {step === 4 && (
        <>
          <LimitFields monthly={draft.monthly} perPayment={draft.perPayment} onMonthly={(monthly) => update({ monthly })} onPerPayment={(perPayment) => update({ perPayment })} />
          {holder && <Alert tone="info" title={t("financeCanChange", { name: holder.name })} />}
          <Summary draft={draft} holderName={holder?.name} holderRole={holder && members.data?.roles[holder.role]} />
          {issue.error && <Alert tone="negative" title={errorMessage(issue.error)} />}
        </>
      )}
    </FlowPanel>
  );
}

function HolderStep({ value, onChange }: { value?: string; onChange: (id: string) => void }) {
  const t = useTranslations("cards.issueFlow");
  const href = useLocalePath();
  const { can } = useAccess();
  const members = useMembers();

  return (
    <>
      <h3 className="text-h3">{t("holderTitle")}</h3>
      {members.error ? (
        <ErrorState error={members.error} onRetry={members.refetch} />
      ) : !members.data ? (
        <div className="grid gap-2" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-16 !rounded-lg" />
          ))}
        </div>
      ) : (
        <PickGroup
          label={t("holderTitle")}
          value={value}
          onChange={onChange}
          options={members.data.items
            .filter((m) => m.status === "active")
            .map((m) => ({ value: m.id, title: m.name, detail: members.data.roles[m.role], lead: <Avatar>{initials(m.name)}</Avatar> }))}
        />
      )}
      {can("team.manage") && (
        <Button variant="ghost" size="sm" asChild>
          <Link href={href("/team")} className="justify-self-start">
            <Plus strokeWidth={1.5} />
            {t("inviteNew")}
          </Link>
        </Button>
      )}
    </>
  );
}

function TypeStep({ draft, update }: { draft: Draft; update: (patch: Partial<Draft>) => void }) {
  const t = useTranslations("cards.issueFlow");
  const tc = useTranslations("common");
  return (
    <>
      <h3 className="text-h3">{t("typeTitle")}</h3>
      <PickGroup<CardType>
        label={t("typeTitle")}
        value={draft.type}
        onChange={(type) => update({ type, address: type === "physical" ? (draft.address ?? t("businessAddress")) : draft.address })}
        options={[
          { value: "virtual", title: t("virtualTitle"), detail: t("virtualBody"), lead: <RowIcon tone="accent"><Smartphone strokeWidth={1.5} /></RowIcon> },
          { value: "physical", title: t("physicalTitle"), detail: t("physicalBody"), lead: <RowIcon tone="accent"><CreditCard strokeWidth={1.5} /></RowIcon> },
        ]}
        className="[&_[role=radio]_.truncate]:whitespace-normal"
      />
      {draft.type === "physical" && (
        <TextField label={t("deliverTo")} hint={t("deliverHint")} value={draft.address ?? ""} onChange={(e) => update({ address: e.target.value })} autoComplete="street-address" />
      )}
      <TextField label={t("labelField")} hint={t("labelHint")} optional={tc("optional")} value={draft.label} maxLength={40} onChange={(e) => update({ label: e.target.value })} />
    </>
  );
}

function FundingStep({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const t = useTranslations("cards.issueFlow");
  const format = useFormat();
  const holdings = useHoldings();
  const options = holdings.data?.items.filter((h) => h.kind === "crypto") ?? [];

  return (
    <>
      <div className="grid gap-1">
        <h3 className="text-h3">{t("fundingTitle")}</h3>
        <p className="text-body-small text-text-muted">{t("fundingBody")}</p>
      </div>
      {holdings.error ? (
        <ErrorState error={holdings.error} onRetry={holdings.refetch} />
      ) : !holdings.data ? (
        <div className="grid gap-2" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-16 !rounded-lg" />
          ))}
        </div>
      ) : (
        <PickGroup
          label={t("fundingTitle")}
          value={value}
          onChange={onChange}
          options={options.map((h) => ({
            value: h.id,
            title: h.asset,
            detail: h.place,
            lead: <CodeMark code={h.asset} />,
            end: <span className="num text-body-small">{format.money(h.balance)}</span>,
          }))}
        />
      )}
    </>
  );
}

function Summary({ draft, holderName, holderRole }: { draft: Draft; holderName?: string; holderRole?: string }) {
  const t = useTranslations("cards.issueFlow");
  const holdings = useHoldings();
  const funding = holdings.data?.items.find((h) => h.id === draft.holdingId);
  return (
    <KeyValues
      className="rounded-lg border border-border p-4"
      items={[
        { label: t("summaryHolder"), value: [holderName, holderRole].filter(Boolean).join(" · ") },
        { label: t("summaryCard"), value: draft.type === "virtual" ? t("virtualTitle") : t("physicalSummary") },
        { label: t("summaryFunding"), value: funding ? `${funding.place} · ${funding.asset}` : "—" },
      ]}
    />
  );
}
