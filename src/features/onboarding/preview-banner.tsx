"use client";

import { ArrowRight, Info, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "use-intl";
import { useMe } from "@/lib/api/queries";
import { useLocalePath } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * Shown across the app while the business is not yet approved: the app works in preview,
 * money can't move yet, and this says why and what to do next. Mounted in the app shell.
 */
export function PreviewBanner() {
  const t = useTranslations("onboarding.banner");
  const href = useLocalePath();
  const { data: me } = useMe();
  const v = me?.business.verification;
  if (!v || v === "approved") return null;

  const urgent = v === "action_required" || v === "rejected";
  const target = v === "not_started" ? "/onboarding" : "/onboarding/status";

  return (
    <div
      role="status"
      className={cn(
        "flex min-h-[48px] items-center gap-3 border-b px-4 py-2 text-body-small md:px-6",
        urgent ? "border-warning-border bg-warning-subtle" : "border-info-border bg-info-subtle",
      )}
    >
      {urgent ? (
        <TriangleAlert className="size-4 shrink-0 text-warning" strokeWidth={1.5} aria-hidden="true" />
      ) : (
        <Info className="size-4 shrink-0 text-info" strokeWidth={1.5} aria-hidden="true" />
      )}
      <p className="min-w-0 flex-1 text-text">{t(`text.${v}`)}</p>
      <Link href={href(target)} className="inline-flex shrink-0 items-center gap-1 rounded-sm font-medium text-accent-text hover:underline">
        {t(`action.${v}`)}
        <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={1.5} aria-hidden="true" />
      </Link>
    </div>
  );
}
