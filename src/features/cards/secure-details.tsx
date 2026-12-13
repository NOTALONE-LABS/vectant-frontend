"use client";

import { Eye, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import { ConfirmIdentity } from "@/components/shared/confirm-identity";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useErrorMessage } from "@/lib/api/errors";
import { revealCard } from "./api";
import type { CardSecrets, PayCard } from "./types";

const SHOW_FOR_MS = 30_000;

/**
 * The only place a card number, expiry and security code ever appear. Masked by default;
 * after the identity check they show for 30 seconds, then the values are dropped from memory.
 * Remount this (key it on the card's status) to wipe anything shown when the card changes.
 */
export function SecureDetails({ card }: { card: PayCard }) {
  const t = useTranslations("cards.secure");
  const errorMessage = useErrorMessage();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [secrets, setSecrets] = useState<CardSecrets | null>(null);
  const frozen = card.status === "frozen";

  // Hide again after 30 seconds, or as soon as the page is no longer visible.
  useEffect(() => {
    if (!secrets) return;
    const timer = window.setTimeout(() => setSecrets(null), SHOW_FOR_MS);
    const onHidden = () => document.visibilityState === "hidden" && setSecrets(null);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onHidden);
    };
  }, [secrets]);

  const onConfirmed = async () => {
    setLoading(true);
    try {
      setSecrets(await revealCard(card.id));
      setConfirming(false);
    } catch (error) {
      setConfirming(false);
      toast(errorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const rows = [
    { label: t("number"), value: secrets?.number ?? `•••• •••• •••• ${card.last4}` },
    { label: t("expires"), value: secrets?.expiry ?? "••/••" },
    { label: t("cvc"), value: secrets?.cvc ?? "•••" },
  ];

  return (
    <section aria-label={t("label")} className="grid gap-4 rounded-xl border-[1.5px] border-border-strong bg-surface-sunken p-5">
      <div className="flex min-h-8 items-center justify-between gap-3">
        <span className="strong inline-flex items-center gap-2 text-body-small">
          <Lock className="size-4" strokeWidth={1.5} aria-hidden="true" />
          {t("title")}
        </span>
        {secrets ? (
          <Button variant="ghost" size="sm" onClick={() => setSecrets(null)}>
            {t("hide")}
          </Button>
        ) : (
          <Button size="sm" disabled={frozen} onClick={() => setConfirming(true)}>
            <Eye strokeWidth={1.5} />
            {t("show")}
          </Button>
        )}
      </div>
      <dl className="grid gap-3 text-body-small" aria-live="polite">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-4">
            <dt className="text-text-muted">{row.label}</dt>
            <dd className="font-mono text-mono tracking-[0.04em] text-text">{row.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-caption text-text-muted">{frozen ? t("frozenHint") : secrets ? t("shownHint") : t("hiddenHint")}</p>

      <Dialog open={confirming} onOpenChange={setConfirming} title={t("title")}>
        <div className="p-6">
          <ConfirmIdentity onConfirmed={onConfirmed} busy={loading} />
        </div>
      </Dialog>
    </section>
  );
}
