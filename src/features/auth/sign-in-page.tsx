"use client";

import { Fingerprint, Mail } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "use-intl";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { TextField } from "@/components/ui/field";
import { ApiError } from "@/lib/api/client";
import { safeNext, useAuthStart, type AuthStep } from "./api";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.9A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.8 14a6.6 6.6 0 0 1 0-4.2V7H2.1a11 11 0 0 0 0 9.9L5.8 14z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4z" />
    </svg>
  );
}

/** Where each answer from the sign-in service leads. Shared by every sign-in step. */
export function useAuthRouting() {
  const router = useRouter();
  const locale = useLocale();
  const params = useSearchParams();
  const next = params.get("next");
  const keep = next ? `&next=${encodeURIComponent(next)}` : "";
  return (step: AuthStep) => {
    if (step.next === "done") router.replace(safeNext(next, locale));
    else if (step.next === "code") router.push(`/${locale}/sign-in/code?ticket=${step.ticket}&email=${encodeURIComponent(step.email ?? "")}${keep}`);
    else router.push(`/${locale}/sign-in/verify?ticket=${step.ticket}${keep}`);
  };
}

export function SignInPage() {
  const t = useTranslations("auth");
  const start = useAuthStart();
  const go = useAuthRouting();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string>();
  const [method, setMethod] = useState<"google" | "passkey" | "email">();

  const begin = (m: "google" | "passkey" | "email", body: { email?: string } = {}) => {
    setMethod(m);
    start.mutate({ method: m, ...body }, {
      onSuccess: go,
      onError: (error) => {
        if (error instanceof ApiError && error.code === "invalid_email") setEmailError(t("invalidEmail"));
      },
    });
  };

  const submitEmail = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError(t("invalidEmail"));
      return;
    }
    setEmailError(undefined);
    begin("email", { email: email.trim() });
  };

  const busy = start.isPending || start.isSuccess;
  const failed = start.isError && !(start.error instanceof ApiError && start.error.code === "invalid_email");

  return (
    <div className="grid gap-8 animate-rise">
      <div className="grid gap-2">
        <h1 className="text-h1">{t("signInTitle")}</h1>
        <p className="text-text-muted">{t("signInBody")}</p>
      </div>

      {failed && <Alert tone="negative" title={t("error")} />}

      <div className="grid gap-3">
        <Button size="lg" className="w-full" loading={busy && method === "google"} disabled={busy} onClick={() => begin("google")}>
          <GoogleMark />
          {t("google")}
        </Button>
        <Button size="lg" className="w-full" loading={busy && method === "passkey"} disabled={busy} onClick={() => begin("passkey")}>
          <Fingerprint strokeWidth={1.5} />
          {t("passkey")}
        </Button>
      </div>

      <div className="flex items-center gap-3 text-body-small text-text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        {t("or")}
        <span className="h-px flex-1 bg-border" />
      </div>

      <form className="grid gap-3" onSubmit={submitEmail} noValidate>
        <TextField
          label={t("email")}
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder={t("emailPlaceholder")}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setEmailError(undefined);
          }}
          error={emailError}
        />
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy && method === "email"} disabled={busy}>
          <Mail strokeWidth={1.5} />
          {t("emailCode")}
        </Button>
      </form>

      <p className="text-body-small text-text-muted">{t("terms")}</p>
    </div>
  );
}
