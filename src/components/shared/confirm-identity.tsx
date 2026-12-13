"use client";

import { Fingerprint } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { Button } from "@/components/ui/button";
import { useStepUp } from "@/lib/api/queries";
import { cn } from "@/lib/utils";

/**
 * "Confirm it's you": passkey first, a six-digit code as the alternative.
 * Used before every sensitive action. Calls `onConfirmed` once the API accepts it.
 */
export function ConfirmIdentity({ onConfirmed, busy }: { onConfirmed: () => void; busy?: boolean }) {
  const t = useTranslations("common.identity");
  const stepUp = useStepUp();
  const [mode, setMode] = useState<"passkey" | "code">("passkey");
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const working = stepUp.isPending || busy;

  const submitCode = (code: string) =>
    stepUp.mutate({ method: "code", code }, { onSuccess: onConfirmed, onError: () => setDigits(["", "", "", "", "", ""]) });

  const setDigit = (i: number, v: string) => {
    const clean = v.replace(/\D/g, "");
    if (clean.length > 1) {
      // Pasted a whole code.
      const next = clean.slice(0, 6).padEnd(6, " ").split("").map((c) => c.trim());
      setDigits(next);
      if (clean.length >= 6) submitCode(clean.slice(0, 6));
      return;
    }
    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    if (clean && i < 5) refs.current[i + 1]?.focus();
    if (next.every(Boolean)) submitCode(next.join(""));
  };

  return (
    <div className="grid justify-items-center gap-5 pt-2 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-accent-subtle text-accent-text" aria-hidden="true">
        <Fingerprint className="size-8" strokeWidth={1.5} />
      </span>
      <div className="grid gap-1">
        <h3 className="text-h2">{t("title")}</h3>
        <p className="max-w-[38ch] text-text-muted">{t("body")}</p>
      </div>

      {mode === "passkey" ? (
        <div className="grid w-full max-w-xs gap-2">
          <Button variant="primary" size="lg" loading={working} onClick={() => stepUp.mutate({ method: "passkey" }, { onSuccess: onConfirmed })}>
            {t("passkey")}
          </Button>
          <Button variant="ghost" onClick={() => setMode("code")}>
            {t("useCode")}
          </Button>
        </div>
      ) : (
        <div className="grid w-full justify-items-center gap-3">
          <div className="flex justify-center gap-2" role="group" aria-label={t("codeLabel")}>
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                value={d}
                autoFocus={i === 0}
                inputMode="numeric"
                autoComplete={i === 0 ? "one-time-code" : "off"}
                aria-label={`${t("codeLabel")} ${i + 1}`}
                disabled={working}
                onChange={(e) => setDigit(i, e.target.value)}
                onKeyDown={(e) => e.key === "Backspace" && !d && i > 0 && refs.current[i - 1]?.focus()}
                className={cn(
                  "num h-[52px] w-[44px] rounded-md border border-border-strong bg-surface text-center text-numeric-md text-text focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-border)] focus:outline-none",
                  stepUp.isError && "border-negative",
                )}
              />
            ))}
          </div>
          <p className={cn("max-w-[36ch] text-body-small", stepUp.isError ? "text-negative" : "text-text-muted")}>{stepUp.isError ? t("invalid") : t("codeHint")}</p>
          <Button variant="ghost" onClick={() => setMode("passkey")}>
            {t("usePasskey")}
          </Button>
        </div>
      )}
    </div>
  );
}
