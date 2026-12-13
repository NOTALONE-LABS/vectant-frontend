"use client";

import { KeyRound } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "use-intl";
import { Button } from "@/components/ui/button";
import { KeyValues } from "@/components/ui/feedback";
import { Card } from "@/components/ui/primitives";

/** Rough network fee per chain for the preview. The wallet shows the exact figure when it signs. */
export const NETWORK_FEE: Record<string, string> = { Ethereum: "≈ 0.0004 ETH", Aptos: "≈ 0.0002 APT" };

/**
 * Wallets are non-custodial: keys stay in the member's embedded wallet and every
 * transaction out of one is signed in the browser. This step shows exactly what
 * will be signed, then asks the wallet to sign it (mocked here).
 */
export function SignWithWallet({ rows, onSigned, onReject, busy }: { rows: { label: ReactNode; value: ReactNode }[]; onSigned: () => void; onReject: () => void; busy?: boolean }) {
  const t = useTranslations("move.sign");
  const [signing, setSigning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const sign = () => {
    setSigning(true);
    // Stands in for the embedded wallet's signature prompt.
    timer.current = setTimeout(() => {
      setSigning(false);
      onSigned();
    }, 1200);
  };

  return (
    <div className="grid gap-5">
      <div className="grid justify-items-center gap-3 pt-2 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-accent-subtle text-accent-text" aria-hidden="true">
          <KeyRound className="size-8" strokeWidth={1.5} />
        </span>
        <h3 className="text-h2">{t("title")}</h3>
        <p className="max-w-[40ch] text-text-muted">{t("body")}</p>
      </div>
      <Card className="grid gap-3 p-4">
        <p className="strong text-body-small">{t("what")}</p>
        <KeyValues items={rows} />
      </Card>
      <p className="text-center text-caption text-text-muted">{t("keys")}</p>
      <div className="grid gap-2">
        <Button variant="primary" size="lg" loading={signing || busy} onClick={sign}>
          {signing ? t("signing") : t("sign")}
        </Button>
        <Button variant="ghost" disabled={signing || busy} onClick={onReject}>
          {t("reject")}
        </Button>
      </div>
    </div>
  );
}
