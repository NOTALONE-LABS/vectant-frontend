"use client";

import { Lock, TriangleAlert } from "lucide-react";
import { useTranslations } from "use-intl";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { RowIcon } from "@/components/ui/primitives";

/** Says what happened, offers a retry and shows the support reference when there is one. */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useTranslations();
  const ref = error instanceof ApiError ? error.supportRef : undefined;
  return (
    <div role="alert" className="grid justify-items-center gap-3 px-6 py-10 text-center">
      <RowIcon tone="negative">
        <TriangleAlert strokeWidth={1.5} />
      </RowIcon>
      <div className="grid gap-1">
        <p className="strong">{t("states.errorTitle")}</p>
        <p className="max-w-[44ch] text-body-small text-text-muted">{t("states.errorBody")}</p>
        {ref && <p className="font-mono text-mono text-text-muted">{t("states.supportRef", { ref })}</p>}
      </div>
      <Button onClick={onRetry}>{t("common.retry")}</Button>
    </div>
  );
}

/** Why something is unavailable, and the next step. */
export function RestrictedState() {
  const t = useTranslations("states");
  return (
    <div className="grid justify-items-center gap-3 px-6 py-16 text-center">
      <RowIcon tone="accent">
        <Lock strokeWidth={1.5} />
      </RowIcon>
      <div className="grid gap-1">
        <p className="strong">{t("restrictedTitle")}</p>
        <p className="max-w-[44ch] text-body-small text-text-muted">{t("restrictedBody")}</p>
      </div>
    </div>
  );
}

export function NotFoundState() {
  const t = useTranslations("states");
  return (
    <div className="grid justify-items-center gap-2 px-6 py-16 text-center">
      <p className="strong">{t("notFoundTitle")}</p>
      <p className="max-w-[44ch] text-body-small text-text-muted">{t("notFoundBody")}</p>
    </div>
  );
}
