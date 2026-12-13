"use client";

import { UserPlus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";
import { RestrictedState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page";
import { useAccess } from "@/lib/access";
import { useAppPathname, useLocalePath } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import { InviteFlow } from "./invite-flow";
import { openInvite } from "./store";

const TABS = [
  { id: "members", href: "/team" },
  { id: "roles", href: "/team/roles" },
  { id: "policies", href: "/team/policies" },
  { id: "audit", href: "/team/audit" },
] as const;

/** Team: one title, link tabs for its four pages, and the invite flow. */
export function TeamLayout({ children }: { children: ReactNode }) {
  const t = useTranslations("team");
  const { can, ready } = useAccess();
  const href = useLocalePath();
  const pathname = useAppPathname();

  if (!ready) return <Skeleton className="h-10 w-[160px]" />;
  if (!can("team.view")) return <Card><RestrictedState /></Card>;

  return (
    <>
      <PageHeader
        title={t("title")}
        actions={
          can("team.manage") && (
            <Button variant="primary" onClick={openInvite}>
              <UserPlus strokeWidth={1.5} />
              {t("invite.action")}
            </Button>
          )
        }
      />
      <nav aria-label={t("title")} className="-mx-4 flex gap-1 overflow-x-auto border-b border-border px-4 md:mx-0 md:px-0">
        {TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.id}
              href={href(tab.href)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-10 shrink-0 items-center whitespace-nowrap px-3 font-medium transition-colors duration-fast hover:text-text",
                "after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-accent after:transition-opacity after:duration-base",
                active ? "text-text after:opacity-100" : "text-text-muted after:opacity-0",
              )}
            >
              {t(`tabs.${tab.id}`)}
            </Link>
          );
        })}
      </nav>
      {children}
      {can("team.manage") && <InviteFlow />}
    </>
  );
}
