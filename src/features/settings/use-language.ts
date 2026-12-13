"use client";

import { usePathname, useRouter } from "next/navigation";
import { useLocale } from "use-intl";
import { LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";
import { swapLocale } from "@/lib/i18n/navigation";

/** Switches the interface language, remembers it, and stays on the same page. */
export function useLanguage() {
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();
  const setLanguage = (next: Locale) => {
    if (next === locale) return;
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    router.replace(swapLocale(pathname, locale, next));
  };
  return { locale, setLanguage, toggle: () => setLanguage(locale === "en" ? "zh" : "en") };
}
