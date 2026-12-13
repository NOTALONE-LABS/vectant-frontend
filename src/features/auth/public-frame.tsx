"use client";

import { Globe, Landmark, ShieldCheck, Users, Wallet } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useLocale, useTranslations } from "use-intl";
import { LogoLockup } from "@/components/brand/logo";
import { LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";
import { swapLocale } from "@/lib/i18n/navigation";

/** Language switch for pages outside the app. Names the other language in that language. */
export function LanguageSwitch({ tone = "default" }: { tone?: "default" | "brand" }) {
  const t = useTranslations("auth");
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();
  const next: Locale = locale === "en" ? "zh" : "en";
  return (
    <button
      onClick={() => {
        document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        router.replace(`${swapLocale(pathname, locale, next)}${window.location.search}`);
      }}
      aria-label={t("languageLabel")}
      lang={next === "zh" ? "zh-Hans" : "en"}
      className={
        tone === "brand"
          ? "inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-md px-3 font-medium text-brand-foreground hover:bg-[color-mix(in_srgb,var(--color-brand-foreground)_12%,transparent)]"
          : "inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-md px-3 font-medium text-text-muted hover:bg-surface-sunken hover:text-text"
      }
    >
      <Globe className="size-4" strokeWidth={1.5} aria-hidden="true" />
      {t("languageSwitch")}
    </button>
  );
}

/**
 * Sign-in, invites and other pages before the app. On desktop a cobalt brand panel sits beside the form;
 * on mobile the form stands alone under the logo.
 */
export function PublicFrame({ children }: { children: ReactNode }) {
  const t = useTranslations("auth");
  const points = [
    { icon: Landmark, text: t("brandPoints.accounts") },
    { icon: Wallet, text: t("brandPoints.crypto") },
    { icon: Users, text: t("brandPoints.team") },
    { icon: ShieldCheck, text: t("brandPoints.security") },
  ];
  return (
    <div className="grid min-h-full lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-12 text-brand-foreground lg:flex">
        <LogoLockup className="h-8 w-auto self-start" />
        <div className="relative grid max-w-[420px] gap-8">
          <p className="text-display">{t("brandLine")}</p>
          <ul className="grid gap-4">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-brand-muted">
                <Icon className="size-5 shrink-0 text-brand-foreground" strokeWidth={1.5} aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-body-small text-brand-muted">{t("regulatory")}</p>
        {/* Points and vectors, the brand's motif: a faint path with one turn ending in a point. */}
        <svg viewBox="0 0 400 400" className="pointer-events-none absolute -end-24 top-24 w-[420px] opacity-20" aria-hidden="true">
          <path d="M20 360 L180 220 L380 60" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="20" cy="360" r="8" fill="none" stroke="currentColor" strokeWidth="3" />
          <circle cx="380" cy="60" r="12" fill="currentColor" />
        </svg>
      </aside>
      <div className="flex min-h-full flex-col">
        <header className="flex items-center justify-between gap-4 px-4 py-4 md:px-8">
          <LogoLockup className="h-[26px] w-auto text-brand lg:invisible" />
          <LanguageSwitch />
        </header>
        <main id="content" className="grid flex-1 place-items-center px-4 pb-16 pt-4 md:px-8">
          <div className="w-full max-w-[400px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
