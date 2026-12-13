"use client";

import { ArrowLeftRight, Ellipsis } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";
import { useAccess } from "@/lib/access";
import { useLocalePath } from "@/lib/i18n/navigation";
import { NAV, type NavId } from "./nav";
import { useShell } from "./store";
import { useNav } from "./use-nav";

const tabClass =
  "grid min-h-[44px] justify-items-center gap-0.5 px-0.5 py-1.5 text-[11px] font-medium leading-[14px] text-text-muted aria-[current=page]:text-accent-text";

/** Mobile navigation: four destinations around a raised Move money button. */
export function Tabbar() {
  const t = useTranslations();
  const href = useLocalePath();
  const { can } = useAccess();
  const { visible, isActive } = useNav();
  const { setLauncherOpen, setMoreOpen } = useShell();

  const tab = (id: NavId): ReactNode => {
    if (!visible(id)) return <span />;
    const Icon = NAV[id].icon;
    return (
      <Link href={href(NAV[id].href)} aria-current={isActive(id) ? "page" : undefined} className={tabClass}>
        <Icon className="size-6" strokeWidth={1.5} aria-hidden="true" />
        <span className="max-w-full truncate">{t(`nav.${id}`)}</span>
      </Link>
    );
  };

  return (
    <nav
      aria-label={t("nav.main")}
      className="fixed inset-x-0 bottom-0 z-sticky grid h-[calc(var(--layout-tabbar)+env(safe-area-inset-bottom,0px))] grid-cols-5 items-center border-t border-border bg-surface pb-[env(safe-area-inset-bottom,0px)] md:hidden"
    >
      {tab("home")}
      {tab("accounts")}
      {can("payments.initiate") ? (
        <button
          aria-label={t("shell.moveMoney")}
          onClick={() => setLauncherOpen(true)}
          className="grid size-[52px] -translate-y-2 place-items-center justify-self-center rounded-full bg-accent text-accent-foreground shadow-md"
        >
          <ArrowLeftRight className="size-6" strokeWidth={1.5} />
        </button>
      ) : (
        <span />
      )}
      {tab("cards")}
      <button onClick={() => setMoreOpen(true)} className={tabClass}>
        <Ellipsis className="size-6" strokeWidth={1.5} aria-hidden="true" />
        <span>{t("nav.more")}</span>
      </button>
    </nav>
  );
}
