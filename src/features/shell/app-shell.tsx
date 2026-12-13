"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useLocale } from "use-intl";
import { ChatHost } from "@/features/chat/chat-host";
import { PreviewPanel } from "@/features/dev/preview-panel";
import { MoveFlowHost } from "@/features/move/flow-host";
import { PreviewBanner } from "@/features/onboarding/preview-banner";
import { CommandPalette } from "@/features/palette/command-palette";
import { setUnauthenticatedHandler } from "@/lib/api/client";
import { MoreSheet, MoveMoneyLauncher } from "./sheets";
import { Sidebar } from "./sidebar";
import { useShell } from "./store";
import { Tabbar } from "./tabbar";
import { Topbar } from "./topbar";

/** Sidebar and top bar stay fixed; only the content area scrolls. */
export function AppShell({ children }: { children: ReactNode }) {
  const collapsed = useShell((s) => s.collapsed);
  const router = useRouter();
  const locale = useLocale();

  // When the session ends, go to sign-in and come back here afterwards.
  useEffect(() => {
    setUnauthenticatedHandler(() => {
      const next = encodeURIComponent(window.location.pathname);
      router.replace(`/${locale}/sign-in?next=${next}`);
    });
  }, [router, locale]);

  return (
    <div
      data-collapsed={collapsed}
      className="group/app grid h-full grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] transition-[grid-template-columns] duration-base ease-standard md:grid-cols-[var(--layout-sidebar-collapsed)_minmax(0,1fr)] lg:data-[collapsed=false]:grid-cols-[var(--layout-sidebar)_minmax(0,1fr)]"
    >
      <Sidebar />
      <div className="flex min-h-0 min-w-0 flex-col">
        <Topbar />
        <PreviewBanner />
        <main id="content" className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="mx-auto grid max-w-content grid-cols-[minmax(0,1fr)] gap-5 px-4 pb-[calc(var(--layout-tabbar)+var(--space-16))] pt-5 md:gap-6 md:px-6 md:pb-16 md:pt-8">
            {children}
          </div>
        </main>
      </div>
      <Tabbar />
      <MoveMoneyLauncher />
      <MoreSheet />
      <MoveFlowHost />
      <ChatHost />
      <CommandPalette />
      <PreviewPanel />
    </div>
  );
}
