"use client";

import { Lock } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { ErrorState } from "@/components/shared/states";
import { Card, Skeleton } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { useNotificationPrefs, useSaveNotificationPrefs } from "./api";
import { CHANNELS, LOCKED_EVENTS, NOTIFICATION_EVENTS, type Channel, type NotificationEvent, type NotificationPrefs } from "./model";
import { SettingsHeader } from "./settings-page";

/** What to hear about and where: in the app, by email, on your phone. Saved as you change it. */
export function NotificationSettingsPage() {
  const t = useTranslations("settings.notifications");
  const { data, error, refetch } = useNotificationPrefs();
  const save = useSaveNotificationPrefs();
  const [local, setLocal] = useState<NotificationPrefs>();
  const prefs = local ?? data;

  const toggle = (event: NotificationEvent, channel: Channel) => {
    if (!prefs) return;
    const next = { ...prefs, [event]: { ...prefs[event], [channel]: !prefs[event][channel] } };
    setLocal(next);
    save.mutate(next, { onSuccess: () => toast(t("saved")), onError: () => setLocal(undefined) });
  };

  return (
    <>
      <SettingsHeader section="notifications" />
      <p className="max-w-[64ch] text-text-muted">{t("intro")}</p>
      <Card>
        {error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : !prefs ? (
          <div className="grid gap-4 p-6">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-5 w-full" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[440px] border-collapse">
              <thead>
                <tr className="text-body-small text-text-muted">
                  <th scope="col" className="px-4 py-3 text-start font-medium md:px-6">{t("event")}</th>
                  {CHANNELS.map((c) => (
                    <th key={c} scope="col" className="w-[84px] px-2 py-3 text-center font-medium">{t(`channels.${c}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {NOTIFICATION_EVENTS.map((event) => {
                  const locked = LOCKED_EVENTS.includes(event);
                  return (
                    <tr key={event} className="border-t border-border">
                      <th scope="row" className="px-4 py-3 text-start font-normal md:px-6">
                        <span className="strong flex items-center gap-1.5">
                          {t(`events.${event}.title`)}
                          {locked && <Lock className="size-[14px] text-text-muted" strokeWidth={1.5} aria-label={t("locked")} />}
                        </span>
                        <span className="block text-body-small text-text-muted">{locked ? t("lockedBody") : t(`events.${event}.body`)}</span>
                      </th>
                      {CHANNELS.map((c) => (
                        <td key={c} className="px-2 py-3 text-center">
                          <input
                            type="checkbox"
                            className="size-[18px] accent-[var(--color-accent)] disabled:opacity-50"
                            checked={locked || prefs[event][c]}
                            disabled={locked}
                            onChange={() => toggle(event, c)}
                            aria-label={`${t(`events.${event}.title`)}: ${t(`channels.${c}`)}`}
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
