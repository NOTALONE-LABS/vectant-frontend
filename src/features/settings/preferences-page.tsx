"use client";

import { useTranslations } from "use-intl";
import { SelectField } from "@/components/ui/field";
import { Card, Skeleton } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { useMe } from "@/lib/api/queries";
import type { Locale } from "@/lib/i18n/config";
import { useTheme, type ThemeChoice } from "@/lib/theme";
import { useSavePreferences } from "./api";
import { Choice } from "./choice";
import { REPORTING_CURRENCIES, TIME_ZONES } from "./model";
import { SettingsHeader } from "./settings-page";
import { useLanguage } from "./use-language";

type ZoneKey = "Asia_Hong_Kong" | "Asia_Singapore" | "Asia_Shanghai" | "Europe_London" | "Europe_Berlin" | "America_New_York" | "UTC";

/** Language, theme, reporting currency and time zone. */
export function PreferencesPage() {
  const t = useTranslations("settings.preferences");
  const { data: me } = useMe();
  const { theme, setTheme } = useTheme();
  const { locale, setLanguage } = useLanguage();
  const save = useSavePreferences();
  const currencyName = new Intl.DisplayNames([locale === "zh" ? "zh-CN" : "en-GB"], { type: "currency" });

  const row = "grid gap-3 border-t border-border px-4 py-5 first:border-t-0 md:grid-cols-[minmax(0,1fr)_minmax(0,320px)] md:items-center md:gap-6 md:px-6";

  return (
    <>
      <SettingsHeader section="preferences" />
      <Card>
        <div className={row}>
          <div>
            <p className="strong">{t("language")}</p>
            <p className="text-body-small text-text-muted">{t("languageHint")}</p>
          </div>
          <div>
            <Choice<Locale> label={t("language")} value={locale} onChange={setLanguage} options={[{ value: "en", label: "English" }, { value: "zh", label: "简体中文" }]} />
          </div>
        </div>
        <div className={row}>
          <div>
            <p className="strong">{t("theme")}</p>
            <p className="text-body-small text-text-muted">{t("themeHint")}</p>
          </div>
          <div>
            <Choice<ThemeChoice>
              label={t("theme")}
              value={theme}
              onChange={setTheme}
              options={(["light", "dark", "system"] as const).map((v) => ({ value: v, label: t(`themes.${v}`) }))}
            />
          </div>
        </div>
        {!me ? (
          <div className="p-6">
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <>
            <div className={row}>
              <div>
                <p className="strong">{t("currency")}</p>
                <p className="text-body-small text-text-muted">{t("currencyHint")}</p>
              </div>
              <SelectField
                label={<span className="sr-only">{t("currency")}</span>}
                className="[&>label]:sr-only"
                value={me.preferences.reportingCurrency}
                onChange={(e) => save.mutate({ reportingCurrency: e.target.value }, { onSuccess: () => toast(t("saved")) })}
                options={REPORTING_CURRENCIES.map((c) => ({ value: c, label: `${c} · ${currencyName.of(c) ?? c}` }))}
              />
            </div>
            <div className={row}>
              <div>
                <p className="strong">{t("timeZone")}</p>
                <p className="text-body-small text-text-muted">{t("timeZoneHint")}</p>
              </div>
              <SelectField
                label={<span className="sr-only">{t("timeZone")}</span>}
                className="[&>label]:sr-only"
                value={me.preferences.timeZone}
                onChange={(e) => save.mutate({ timeZone: e.target.value }, { onSuccess: () => toast(t("saved")) })}
                options={TIME_ZONES.map((z) => ({ value: z, label: t(`zones.${z.replace("/", "_") as ZoneKey}`) }))}
              />
            </div>
          </>
        )}
      </Card>
    </>
  );
}
