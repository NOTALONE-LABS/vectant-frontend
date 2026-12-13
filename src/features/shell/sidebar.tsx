"use client";

import { ArrowLeftRight, ChevronsUpDown, PanelLeft } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "use-intl";
import { LogoLockup, LogoSymbol } from "@/components/brand/logo";
import { Button, IconButton } from "@/components/ui/button";
import { Avatar, Badge } from "@/components/ui/primitives";
import { Tooltip } from "@/components/ui/tooltip";
import { useAccess } from "@/lib/access";
import { useMe } from "@/lib/api/queries";
import { useLocalePath } from "@/lib/i18n/navigation";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn, initials } from "@/lib/utils";
import { NAV, NAV_GROUPS } from "./nav";
import { useShell } from "./store";
import { useNav } from "./use-nav";
import { WorkspaceMenu } from "./workspace-menu";

/** Shown only when the rail is expanded: desktop width and not collapsed by the user. */
const whenExpanded = "hidden lg:group-data-[collapsed=false]/app:block";
const whenRail = "lg:group-data-[collapsed=false]/app:hidden";

/** The cobalt navigation rail: the brand surface of the app. */
export function Sidebar() {
  const t = useTranslations();
  const href = useLocalePath();
  const { data: me } = useMe();
  const { can } = useAccess();
  const { filter, isActive } = useNav();
  const { collapsed, toggleCollapsed, setLauncherOpen } = useShell();
  const expanded = useMediaQuery("(min-width: 1024px)") && !collapsed;

  return (
    <aside
      aria-label={t("nav.main")}
      className="hidden min-h-0 flex-col gap-4 overflow-y-auto overflow-x-hidden bg-sidebar px-2 py-4 text-brand-foreground md:flex lg:group-data-[collapsed=false]/app:px-3 [&_:focus-visible]:outline-brand-foreground"
    >
      <div className="flex h-8 items-center justify-center lg:group-data-[collapsed=false]/app:justify-between lg:group-data-[collapsed=false]/app:ps-2">
        <LogoLockup className={cn("h-[22px]", whenExpanded)} />
        <LogoSymbol className={cn("size-6", whenRail)} />
        <IconButton aria-label={t("nav.collapse")} size="sm" tone="brand" onClick={toggleCollapsed} className={cn("!hidden", "lg:group-data-[collapsed=false]/app:!grid")}>
          <PanelLeft strokeWidth={1.5} />
        </IconButton>
      </div>

      {can("payments.initiate") && (
        <Tooltip label={t("shell.moveMoney")} disabled={expanded}>
          <Button variant="inverted" onClick={() => setLauncherOpen(true)} aria-label={t("shell.moveMoney")} className="w-full px-0">
            <ArrowLeftRight strokeWidth={1.5} />
            <span className={cn(whenExpanded, "lg:group-data-[collapsed=false]/app:inline")}>{t("shell.moveMoney")}</span>
          </Button>
        </Tooltip>
      )}

      {NAV_GROUPS.map((group) => {
        const items = filter(group.items);
        if (items.length === 0) return null;
        return (
          <nav key={group.id} aria-label={t(`nav.${group.id}`)} className="grid gap-0.5 border-t border-[rgb(255_255_255/0.16)] pt-2 lg:group-data-[collapsed=false]/app:border-0 lg:group-data-[collapsed=false]/app:pt-0">
            <div className={cn("whitespace-nowrap px-3 pb-1 pt-2 text-caption text-brand-muted", whenExpanded)}>{t(`nav.${group.id}`)}</div>
            {items.map((id) => {
              const { icon: Icon, href: path } = NAV[id];
              const active = isActive(id);
              const badge = id === "payments" ? (me?.counts.approvalsWaiting ?? 0) : 0;
              return (
                <Tooltip key={id} label={t(`nav.${id}`)} disabled={expanded}>
                  <Link
                    href={href(path)}
                    aria-current={active ? "page" : undefined}
                    aria-label={t(`nav.${id}`)}
                    className={cn(
                      "flex h-[36px] items-center justify-center gap-3 whitespace-nowrap rounded-md font-medium transition-colors duration-fast ease-standard lg:group-data-[collapsed=false]/app:justify-start lg:group-data-[collapsed=false]/app:px-3",
                      active
                        ? "bg-[rgb(255_255_255/0.14)] text-brand-foreground"
                        : "text-brand-muted hover:bg-[rgb(255_255_255/0.08)] hover:text-brand-foreground",
                    )}
                  >
                    <Icon className="size-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    <span className={cn(whenExpanded, "lg:group-data-[collapsed=false]/app:inline")}>{t(`nav.${id}`)}</span>
                    {badge > 0 && (
                      <span className={cn("ms-auto", whenExpanded)}>
                        <Badge tone="brand" label={t("nav.waiting", { count: badge })}>
                          {badge}
                        </Badge>
                      </span>
                    )}
                  </Link>
                </Tooltip>
              );
            })}
          </nav>
        );
      })}

      {me && (
        <div className="mt-auto">
          <WorkspaceMenu side={expanded ? "top" : "right"}>
            <button
              title={me.business.name}
              className="flex h-[44px] w-full items-center justify-center gap-3 rounded-md text-start transition-colors duration-fast ease-standard hover:bg-[rgb(255_255_255/0.1)] data-[state=open]:bg-[rgb(255_255_255/0.1)] lg:group-data-[collapsed=false]/app:h-auto lg:group-data-[collapsed=false]/app:justify-start lg:group-data-[collapsed=false]/app:p-2"
            >
              <Avatar tone="brand">{initials(me.business.name)}</Avatar>
              <span className={cn("min-w-0 flex-1", whenExpanded)}>
                <span className="strong block truncate text-body-small">{me.business.name}</span>
                <span className="block truncate text-caption text-brand-muted">
                  {me.user.name} · {me.user.roleLabel}
                </span>
              </span>
              <ChevronsUpDown className={cn("size-4 shrink-0", whenExpanded)} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </WorkspaceMenu>
        </div>
      )}
    </aside>
  );
}
