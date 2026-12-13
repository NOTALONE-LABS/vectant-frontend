export const locales = ["en", "zh"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
export const LOCALE_COOKIE = "vt-locale";

/** BCP 47 tag used for <html lang> and Intl formatting. */
export const languageTag: Record<Locale, string> = { en: "en", zh: "zh-Hans" };
export const intlLocale: Record<Locale, string> = { en: "en-GB", zh: "zh-CN" };

export const isLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);

/** Picks a supported locale from an Accept-Language header. */
export function negotiateLocale(header: string | null | undefined): Locale {
  if (!header) return defaultLocale;
  const wanted = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { tag } of wanted) {
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return defaultLocale;
}
