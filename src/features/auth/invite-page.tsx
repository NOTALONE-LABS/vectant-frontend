"use client";

import { Check, Fingerprint, MailX } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Avatar, Card, Skeleton } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api/client";
import { useLocalePath } from "@/lib/i18n/navigation";
import { initials } from "@/lib/utils";
import { useAcceptInvite, useInvite } from "./api";

/** Accept a team invite: see who invited you and what you can do, then add a passkey. */
export function InvitePage() {
  const t = useTranslations("auth.invite");
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const href = useLocalePath();
  const invite = useInvite(token);
  const accept = useAcceptInvite();
  const [step, setStep] = useState<"details" | "passkey">("details");

  if (invite.error) {
    if (invite.error instanceof ApiError && invite.error.status === 404) {
      return (
        <div className="grid justify-items-center gap-6 text-center animate-rise">
          <span className="grid size-16 place-items-center rounded-full bg-surface-sunken text-text-muted" aria-hidden="true">
            <MailX className="size-8" strokeWidth={1.5} />
          </span>
          <div className="grid gap-2">
            <h1 className="text-h1">{t("expiredTitle")}</h1>
            <p className="text-text-muted">{t("expiredBody")}</p>
          </div>
          <Button asChild>
            <Link href={href("/sign-in")}>{t("goToSignIn")}</Link>
          </Button>
        </div>
      );
    }
    return <ErrorState error={invite.error} onRetry={invite.refetch} />;
  }

  if (!invite.data) {
    return (
      <div className="grid gap-6" aria-busy="true">
        <Skeleton className="size-[56px] !rounded-full" />
        <Skeleton className="h-8 w-[240px]" />
        <Skeleton className="h-[160px] w-full !rounded-xl" />
      </div>
    );
  }

  const data = invite.data;

  if (data.accepted) {
    return (
      <div className="grid gap-6 animate-rise">
        <h1 className="text-h1">{t("title", { business: data.business })}</h1>
        <p className="text-text-muted">{t("alreadyAccepted")}</p>
        <Button asChild variant="primary" size="lg">
          <Link href={href("/sign-in")}>{t("goToSignIn")}</Link>
        </Button>
      </div>
    );
  }

  if (step === "passkey") {
    return (
      <div className="grid gap-8 animate-step-in">
        <div className="grid justify-items-center gap-4 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-accent-subtle text-accent-text" aria-hidden="true">
            <Fingerprint className="size-8" strokeWidth={1.5} />
          </span>
          <div className="grid gap-2">
            <h1 className="text-h1">{t("passkeyTitle")}</h1>
            <p className="text-text-muted">{t("passkeyBody")}</p>
          </div>
        </div>
        <div className="grid gap-2">
          <Button variant="primary" size="lg" loading={accept.isPending || accept.isSuccess} onClick={() => accept.mutate(token, { onSuccess: () => router.replace(href("/home")) })}>
            {t("createPasskey")}
          </Button>
          <Button variant="ghost" disabled={accept.isPending} onClick={() => setStep("details")}>
            {t("back")}
          </Button>
        </div>
        {accept.isError && <p role="alert" className="text-center text-body-small text-negative">{t("acceptFailed")}</p>}
      </div>
    );
  }

  return (
    <div className="grid gap-8 animate-rise">
      <div className="grid gap-4">
        <Avatar className="size-[56px] text-h3">{initials(data.invitedBy)}</Avatar>
        <div className="grid gap-2">
          <h1 className="text-h1 [overflow-wrap:anywhere]">{t("title", { business: data.business })}</h1>
          <p className="text-text-muted">{t("body", { name: data.invitedBy, role: data.roleLabel })}</p>
        </div>
      </div>
      <Card className="grid gap-3 p-5">
        <p className="strong">{t("access", { role: data.roleLabel })}</p>
        <ul className="grid gap-2">
          {data.access.map((line) => (
            <li key={line} className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-positive" strokeWidth={1.5} aria-hidden="true" />
              {line}
            </li>
          ))}
        </ul>
      </Card>
      <div className="grid gap-3">
        <Button variant="primary" size="lg" onClick={() => setStep("passkey")}>
          {t("accept")}
        </Button>
        <p className="text-center text-body-small text-text-muted">
          {t("signInAs", { email: data.email })} · {t("notYou", { name: data.invitedBy })}
        </p>
      </div>
    </div>
  );
}
