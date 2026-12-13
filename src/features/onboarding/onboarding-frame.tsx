"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useLocale } from "use-intl";
import { LogoLockup } from "@/components/brand/logo";
import { LanguageSwitch } from "@/features/auth/public-frame";
import { setUnauthenticatedHandler } from "@/lib/api/client";

/** Verification happens outside the app shell: a quiet header with the logo, language and nothing else to wander into. */
export function OnboardingFrame({ children }: { children: ReactNode }) {
  const router = useRouter();
  const locale = useLocale();

  useEffect(() => {
    setUnauthenticatedHandler(() => {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      router.replace(`/${locale}/sign-in?next=${next}`);
    });
  }, [router, locale]);

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-sticky flex h-[64px] items-center justify-between gap-4 border-b border-border bg-surface px-4 md:px-8">
        <LogoLockup className="h-[26px] w-auto text-brand" />
        <LanguageSwitch />
      </header>
      <main id="content" className="flex-1 px-4 pb-16 pt-6 md:px-8 md:pt-10">
        {children}
      </main>
    </div>
  );
}
