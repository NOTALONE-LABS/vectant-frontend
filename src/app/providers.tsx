"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { IntlProvider } from "use-intl";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setApiLocale } from "@/lib/api/client";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages";

/** Until the real API exists the app talks to a mock backend running in the browser. */
const MOCKING = process.env.NEXT_PUBLIC_API_MOCKING !== "off";

export function Providers({ locale, messages, children }: { locale: Locale; messages: Messages; children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true } },
      }),
  );
  const [apiReady, setApiReady] = useState(!MOCKING);
  setApiLocale(locale);

  useEffect(() => {
    if (!MOCKING) return;
    let cancelled = false;
    import("@/mocks/browser")
      .then(({ worker }) => worker.start({ onUnhandledFrame: "bypass", quiet: true }))
      .then(() => !cancelled && setApiReady(true));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <IntlProvider locale={locale} messages={messages} timeZone={Intl.DateTimeFormat().resolvedOptions().timeZone}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider delayDuration={300}>
          {apiReady ? children : null}
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </IntlProvider>
  );
}
