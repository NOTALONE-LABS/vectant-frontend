"use client";

import { Fingerprint, MailCheck } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useLocalePath } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import { useAuthCode, useResendCode, useSecondFactor } from "./api";
import { CodeInput, emptyCode } from "./code-input";
import { useAuthRouting } from "./sign-in-page";

function StepHead({ icon, title, body }: { icon: React.ReactNode; title: string; body: React.ReactNode }) {
  return (
    <div className="grid justify-items-center gap-4 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-accent-subtle text-accent-text [&_svg]:size-8" aria-hidden="true">
        {icon}
      </span>
      <div className="grid gap-2">
        <h1 className="text-h1">{title}</h1>
        <p className="text-text-muted">{body}</p>
      </div>
    </div>
  );
}

function useBackToSignIn() {
  const href = useLocalePath();
  const next = useSearchParams().get("next");
  return href(`/sign-in${next ? `?next=${encodeURIComponent(next)}` : ""}`);
}

/** Step two of email sign-in: the code we emailed. */
export function EmailCodePage() {
  const t = useTranslations("auth");
  const params = useSearchParams();
  const ticket = params.get("ticket") ?? "";
  const email = params.get("email") ?? "";
  const back = useBackToSignIn();
  const go = useAuthRouting();
  const check = useAuthCode();
  const resend = useResendCode();
  const [digits, setDigits] = useState(emptyCode);
  const [wait, setWait] = useState(30);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  return (
    <div className="grid gap-8 animate-rise">
      <StepHead icon={<MailCheck strokeWidth={1.5} />} title={t("codeTitle")} body={t.rich("codeBody", { address: email, email: (chunks) => <span className="strong text-text [overflow-wrap:anywhere]">{chunks}</span> })} />
      <div className="grid justify-items-center gap-3">
        <CodeInput
          value={digits}
          onChange={(v) => {
            setDigits(v);
            if (check.isError) check.reset();
          }}
          onComplete={(code) => check.mutate({ ticket, code }, { onSuccess: go, onError: () => setDigits(emptyCode()) })}
          label={t("codeLabel")}
          invalid={check.isError}
          disabled={check.isPending || check.isSuccess}
        />
        <p className={cn("max-w-[36ch] text-center text-body-small", check.isError ? "text-negative" : "text-text-muted")} role={check.isError ? "alert" : undefined}>
          {check.isPending || check.isSuccess ? t("checking") : check.isError ? t("invalidCode") : t("codeHint")}
        </p>
      </div>
      <div className="grid gap-2">
        <Button
          variant="ghost"
          disabled={wait > 0 || resend.isPending}
          onClick={() =>
            resend.mutate(ticket, {
              onSuccess: () => {
                toast(t("resent"));
                setWait(30);
              },
            })
          }
        >
          {wait > 0 ? t("resendIn", { seconds: wait }) : t("resend")}
        </Button>
        <Button asChild variant="ghost">
          <Link href={back}>{t("wrongEmail")}</Link>
        </Button>
      </div>
    </div>
  );
}

/** Two-step verification: passkey first, an authenticator code as the alternative. */
export function SecondFactorPage() {
  const t = useTranslations("auth");
  const ticket = useSearchParams().get("ticket") ?? "";
  const back = useBackToSignIn();
  const go = useAuthRouting();
  const verify = useSecondFactor();
  const [mode, setMode] = useState<"passkey" | "code">("passkey");
  const [digits, setDigits] = useState(emptyCode);
  const busy = verify.isPending || verify.isSuccess;

  return (
    <div className="grid gap-8 animate-rise">
      <StepHead icon={<Fingerprint strokeWidth={1.5} />} title={t("factorTitle")} body={t("factorBody")} />
      {mode === "passkey" ? (
        <div className="grid gap-2">
          <Button variant="primary" size="lg" className="w-full" loading={busy} onClick={() => verify.mutate({ ticket, method: "passkey" }, { onSuccess: go })}>
            {t("factorPasskey")}
          </Button>
          <Button variant="ghost" onClick={() => setMode("code")}>
            {t("factorUseCode")}
          </Button>
        </div>
      ) : (
        <div className="grid justify-items-center gap-3">
          <CodeInput
            value={digits}
            onChange={(v) => {
              setDigits(v);
              if (verify.isError) verify.reset();
            }}
            onComplete={(code) => verify.mutate({ ticket, method: "code", code }, { onSuccess: go, onError: () => setDigits(emptyCode()) })}
            label={t("codeLabel")}
            invalid={verify.isError}
            disabled={busy}
          />
          <p className={cn("max-w-[36ch] text-center text-body-small", verify.isError ? "text-negative" : "text-text-muted")} role={verify.isError ? "alert" : undefined}>
            {busy ? t("checking") : verify.isError ? t("invalidCode") : t("factorCodeHint")}
          </p>
          <Button variant="ghost" onClick={() => setMode("passkey")}>
            {t("factorUsePasskey")}
          </Button>
        </div>
      )}
      <Button asChild variant="ghost">
        <Link href={back}>{t("startOver")}</Link>
      </Button>
    </div>
  );
}
