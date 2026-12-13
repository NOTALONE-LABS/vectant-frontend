"use client";

import type { ReactNode } from "react";
import { MoreSheet, MoveMoneyLauncher } from "./sheets";
import { Sidebar } from "./sidebar";
import { useShell } from "./store";
import { Tabbar } from "./tabbar";
import { Topbar } from "./topbar";

/** Sidebar and top bar stay fixed; only the content area scrolls. */
export function AppShell({ children }: { children: ReactNode }) {
  const collapsed = useShell((s) => s.collapsed);
  return (
    <div
      data-collapsed={collapsed}
      className="group/app grid h-full grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] transition-[grid-template-columns] duration-base ease-standard md:grid-cols-[var(--layout-sidebar-collapsed)_minmax(0,1fr)] lg:data-[collapsed=false]:grid-cols-[var(--layout-sidebar)_minmax(0,1fr)]"
    >
      <Sidebar />
      <div className="flex min-h-0 min-w-0 flex-col">
        <Topbar />
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="mx-auto grid max-w-content grid-cols-[minmax(0,1fr)] gap-5 px-4 pb-[calc(var(--layout-tabbar)+var(--space-16))] pt-5 md:gap-6 md:px-6 md:pb-16 md:pt-8">
            {children}
          </div>
        </main>
      </div>
      <Tabbar />
      <MoveMoneyLauncher />
      <MoreSheet />
    </div>
  );
}
