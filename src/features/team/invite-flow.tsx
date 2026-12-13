"use client";

import { useState } from "react";
import { useTranslations } from "use-intl";
import { AmountInput } from "@/components/shared/amount-input";
import { ConfirmIdentity } from "@/components/shared/confirm-identity";
import { FlowPanel } from "@/components/shared/flow-panel";
import { PickGroup } from "@/components/shared/pick";
import { ResultHeader } from "@/components/shared/result";
import { Button } from "@/components/ui/button";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { TextField } from "@/components/ui/field";
import { useErrorMessage } from "@/lib/api/errors";
import type { Role } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { useInvite } from "./api";
import { ROLES, SENDS_MONEY } from "./model";
import { useInviteFlow } from "./store";

type Step = "who" | "role" | "review" | "confirm" | "done";
const ORDER: Step[] = ["who", "role", "review"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Invite someone: who, role and limit, review, confirm it's you, sent. */
export function InviteFlow() {
  const t = useTranslations("team");
  const tc = useTranslations("common");
  const format = useFormat();
  const errorMessage = useErrorMessage();
  const { open, setOpen } = useInviteFlow();
  const invite = useInvite();
  const [step, setStep] = useState<Step>("who");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [role, setRole] = useState<Role>();
  const [limit, setLimit] = useState("");

  const reset = () => {
    setStep("who");
    setName("");
    setEmail("");
    setTouched(false);
    setRole(undefined);
    setLimit("");
    invite.reset();
  };
  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setTimeout(reset, 300);
  };

  const emailError = touched && !EMAIL.test(email.trim()) ? t("invite.emailError") : undefined;
  const index = ORDER.indexOf(step);
  const back = index > 0 ? () => setStep(ORDER[index - 1]) : step === "confirm" ? () => setStep("review") : undefined;
  const withLimit = role && SENDS_MONEY.includes(role) && Number(limit) > 0;

  const submit = () =>
    invite.mutate({ name, email, role: role!, perPayment: withLimit ? limit : undefined }, { onSuccess: () => setStep("done"), onError: () => setStep("review") });

  const footer =
    step === "who" ? (
      <Button
        variant="primary"
        size="lg"
        disabled={!name.trim() || !email.trim()}
        onClick={() => {
          setTouched(true);
          if (EMAIL.test(email.trim())) setStep("role");
        }}
      >
        {tc("continue")}
      </Button>
    ) : step === "role" ? (
      <Button variant="primary" size="lg" disabled={!role} onClick={() => setStep("review")}>
        {tc("review")}
      </Button>
    ) : step === "review" ? (
      <Button variant="primary" size="lg" onClick={() => setStep("confirm")}>
        {t("invite.send")}
      </Button>
    ) : step === "done" ? (
      <>
        <Button size="lg" onClick={reset}>
          {t("invite.another")}
        </Button>
        <Button variant="primary" size="lg" onClick={() => onOpenChange(false)}>
          {tc("done")}
        </Button>
      </>
    ) : null;

  return (
    <FlowPanel
      open={open}
      onOpenChange={onOpenChange}
      title={t("invite.title")}
      step={index >= 0 ? index + 1 : undefined}
      steps={ORDER.length}
      onBack={back}
      stepKey={step}
      footer={footer}
      tall={false}
    >
      {step === "who" && (
        <>
          <p className="text-text-muted">{t("invite.whoBody")}</p>
          <TextField label={t("invite.name")} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" autoFocus />
          <TextField
            label={t("invite.email")}
            type="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => email && setTouched(true)}
            error={emailError}
            hint={t("invite.emailHint")}
            autoComplete="off"
          />
        </>
      )}

      {step === "role" && (
        <>
          <PickGroup
            label={t("invite.role")}
            value={role}
            onChange={setRole}
            options={ROLES.filter((r) => r !== "owner").map((r) => ({ value: r, title: t(`roleNames.${r}`), detail: t(`roleDescriptions.${r}`) }))}
          />
          {role && SENDS_MONEY.includes(role) && (
            <AmountInput label={t("invite.limit")} value={limit} onChange={setLimit} asset="USD" mark="US" hint={t("invite.limitHint")} />
          )}
        </>
      )}

      {step === "review" && (
        <>
          <p className="text-h3">{t("invite.reviewSentence", { name: name.trim(), role: role ? t(`roleNames.${role}`) : "" })}</p>
          <KeyValues
            items={[
              { label: t("invite.name"), value: name.trim() },
              { label: t("invite.email"), value: email.trim() },
              { label: t("invite.role"), value: role ? t(`roleNames.${role}`) : "" },
              ...(role && SENDS_MONEY.includes(role) ? [{ label: t("invite.limit"), value: withLimit ? format.money({ amount: limit, asset: "USD" }) : t("member.noLimit") }] : []),
            ]}
          />
          <Alert title={t("invite.expiresTitle")}>{t("invite.expiresBody")}</Alert>
          {invite.isError && <Alert tone="negative" title={errorMessage(invite.error)} />}
        </>
      )}

      {step === "confirm" && <ConfirmIdentity busy={invite.isPending} onConfirmed={submit} />}

      {step === "done" && (
        <ResultHeader tone="success" title={t("invite.sentTitle")}>
          {t("invite.sentBody", { email: email.trim() })}
        </ResultHeader>
      )}
    </FlowPanel>
  );
}
