"use client";

import { Bell, ChevronDown, CircleHelp, PanelLeft, Search } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "use-intl";
import { IconButton } from "@/components/ui/button";
import { Avatar } from "@/components/ui/primitives";
import { NotificationsPanel } from "@/features/notifications/notifications-panel";
import { openPalette } from "@/features/palette/store";
import { useMe } from "@/lib/api/queries";
import { useLocalePath } from "@/lib/i18n/navigation";
import { initials } from "@/lib/utils";
import { useShell } from "./store";
import { WorkspaceMenu } from "./workspace-menu";

export function Topbar() {
  const t = useTranslations();
  const href = useLocalePath();
  const { data: me } = useMe();
  const { toggleCollapsed } = useShell();
  const unread = me?.counts.notificationsUnread ?? 0;

  return (
    <header className="flex h-[var(--layout-topbar)] shrink-0 items-center gap-1 border-b border-border bg-background px-3 md:gap-3 md:px-6">
      {me && (
        <WorkspaceMenu side="top">
          <button className="flex h-10 min-w-0 flex-1 items-center gap-2 px-1 text-start md:hidden">
            <Avatar>{initials(me.business.name)}</Avatar>
            <span className="strong truncate">{me.business.name}</span>
            <ChevronDown className="size-4 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </WorkspaceMenu>
      )}

      <IconButton aria-label={t("nav.expand")} onClick={toggleCollapsed} className="!hidden lg:group-data-[collapsed=true]/app:!grid">
        <PanelLeft strokeWidth={1.5} />
      </IconButton>

      <button
        onClick={openPalette}
        className="hidden h-[36px] max-w-[400px] flex-1 cursor-text items-center gap-2 rounded-md border border-border bg-surface px-3 text-start text-text-muted md:flex"
      >
        <Search className="size-4" strokeWidth={1.5} aria-hidden="true" />
        <span>{t("shell.searchPrompt")}</span>
        <kbd className="ms-auto rounded-xs border border-border px-1.5 py-[1px] font-sans text-caption">⌘K</kbd>
      </button>

      <div className="ms-auto flex items-center gap-1">
        <IconButton aria-label={t("shell.search")} onClick={openPalette} className="md:!hidden">
          <Search strokeWidth={1.5} />
        </IconButton>
        <Link
          href={href("/help")}
          aria-label={t("nav.help")}
          title={t("nav.help")}
          className="grid size-10 place-items-center rounded-md text-text-muted transition-colors duration-fast ease-standard hover:bg-surface-sunken hover:text-text"
        >
          <CircleHelp className="size-5" strokeWidth={1.5} />
        </Link>
        <NotificationsPanel>
          <IconButton aria-label={t("shell.notifications", { count: unread })}>
            <Bell strokeWidth={1.5} />
            {unread > 0 && <span className="absolute end-[9px] top-[9px] size-2 rounded-full bg-accent shadow-[0_0_0_2px_var(--color-background)]" />}
          </IconButton>
        </NotificationsPanel>
      </div>
    </header>
  );
}
