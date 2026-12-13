"use client";

import { Bell, Building2, ChevronRight, ShieldCheck, SlidersHorizontal, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "use-intl";
import { PageHeader } from "@/components/ui/page";
import { RowIcon, interactiveCard } from "@/components/ui/primitives";
import { useLocalePath } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

export const SETTINGS_SECTIONS: { id: "business" | "security" | "notifications" | "preferences"; icon: LucideIcon }[] = [
  { id: "business", icon: Building2 },
  { id: "security", icon: ShieldCheck },
  { id: "notifications", icon: Bell },
  { id: "preferences", icon: SlidersHorizontal },
];

/** The settings index: four sections, each one tap away. */
export function SettingsPage() {
  const t = useTranslations("settings");
  const href = useLocalePath();
  return (
    <>
      <PageHeader title={t("title")} />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
        {SETTINGS_SECTIONS.map(({ id, icon: Icon }) => (
          <Link key={id} href={href(`/settings/${id}`)} className={cn(interactiveCard, "flex items-center gap-4 p-5")}>
            <RowIcon tone="accent">
              <Icon strokeWidth={1.5} />
            </RowIcon>
            <span className="grid min-w-0 flex-1 gap-0.5">
              <span className="strong">{t(`sections.${id}.title`)}</span>
              <span className="text-body-small text-text-muted">{t(`sections.${id}.body`)}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </>
  );
}

/** Header for a settings sub-page, with a way back to the index. */
export function SettingsHeader({ section }: { section: (typeof SETTINGS_SECTIONS)[number]["id"] }) {
  const t = useTranslations("settings");
  return <PageHeader title={t(`sections.${section}.title`)} back={{ href: "/settings", label: t("title") }} />;
}
