"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronRight, ChevronsUpDown, CircleHelp, Globe, LogOut, Moon, SlidersHorizontal, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";
import { Avatar } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { useLanguage } from "@/features/settings/use-language";
import { useMe, useSignOut, useSwitchBusiness } from "@/lib/api/queries";
import { useLocalePath } from "@/lib/i18n/navigation";
import { initials } from "@/lib/utils";
import { useTheme, type ThemeChoice } from "@/lib/theme";
import { useNav } from "./use-nav";

const itemClass =
  "flex h-[36px] w-full cursor-pointer select-none items-center gap-3 rounded-md px-3 font-medium text-text outline-none data-[highlighted]:bg-surface-sunken [&_svg]:size-5 [&_svg]:text-text-muted";

const nextTheme: Record<ThemeChoice, ThemeChoice> = { light: "dark", dark: "system", system: "light" };

/** Business, team, settings, language, theme and sign out. Opens upward from the foot of the sidebar. */
export function WorkspaceMenu({ children, side = "top" }: { children: ReactNode; side?: "top" | "right" }) {
  const t = useTranslations();
  const router = useRouter();
  const { toggle: switchLanguage } = useLanguage();
  const { data: me } = useMe();
  const switchBusiness = useSwitchBusiness();
  const signOut = useSignOut();
  const href = useLocalePath();
  const { visible } = useNav();
  const { theme, setTheme } = useTheme();

  const themeLabel = { light: t("shell.themeLight"), dark: t("shell.themeDark"), system: t("shell.themeSystem") }[theme];
  const businesses = me?.businesses ?? [];
  const chooseBusiness = (id: string, name: string) => {
    if (id === me?.business.id) return;
    switchBusiness.mutate(id, {
      onSuccess: () => {
        toast(t("settings.workspace.switched", { name }));
        router.push(href("/home"));
      },
    });
  };

  return (
    <Menu.Root>
      <Menu.Trigger asChild>{children}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          side={side}
          align="start"
          sideOffset={8}
          className="z-dropdown min-w-[232px] animate-pop rounded-lg border border-border bg-surface-raised p-1 shadow-md"
        >
          {businesses.length > 1 && (
            <>
              <Menu.Sub>
                <Menu.SubTrigger className={itemClass}>
                  <ChevronsUpDown strokeWidth={1.5} />
                  {t("shell.switchBusiness")}
                  <ChevronRight className="ms-auto rtl:rotate-180" strokeWidth={1.5} />
                </Menu.SubTrigger>
                <Menu.Portal>
                  <Menu.SubContent sideOffset={6} collisionPadding={8} className="z-dropdown w-[min(320px,calc(100vw-16px))] animate-pop rounded-lg border border-border bg-surface-raised p-1 shadow-md">
                    <Menu.Label className="px-3 pb-1 pt-2 text-caption text-text-muted">{t("settings.workspace.businesses")}</Menu.Label>
                    {businesses.map((b) => (
                      <Menu.Item key={b.id} className={`${itemClass} h-auto min-h-[52px] py-2`} onSelect={() => chooseBusiness(b.id, b.name)}>
                        <Avatar>{initials(b.name)}</Avatar>
                        <span className="grid min-w-0 flex-1">
                          <span className="truncate">{b.name}</span>
                          <span className="text-caption font-normal text-text-muted">{t(`settings.business.verification.${b.verification}`)}</span>
                        </span>
                        {b.id === me?.business.id && <Check className="!text-accent-text" strokeWidth={2} aria-label={t("settings.workspace.current")} />}
                      </Menu.Item>
                    ))}
                  </Menu.SubContent>
                </Menu.Portal>
              </Menu.Sub>
              <Menu.Separator className="my-1 border-t border-border" />
            </>
          )}
          {visible("team") && (
            <Menu.Item asChild className={itemClass}>
              <Link href={href("/team")}>
                <Users strokeWidth={1.5} />
                {t("nav.team")}
              </Link>
            </Menu.Item>
          )}
          {visible("settings") && (
            <Menu.Item asChild className={itemClass}>
              <Link href={href("/settings")}>
                <SlidersHorizontal strokeWidth={1.5} />
                {t("nav.settings")}
              </Link>
            </Menu.Item>
          )}
          <Menu.Item asChild className={itemClass}>
            <Link href={href("/help")}>
              <CircleHelp strokeWidth={1.5} />
              {t("nav.help")}
            </Link>
          </Menu.Item>
          <Menu.Separator className="my-1 border-t border-border" />
          <Menu.Item className={itemClass} onSelect={switchLanguage}>
            <Globe strokeWidth={1.5} />
            {t("shell.language")}
            <span className="ms-auto text-body-small font-normal text-text-muted">{t("shell.languageName")}</span>
          </Menu.Item>
          <Menu.Item
            className={itemClass}
            onSelect={(event) => {
              event.preventDefault();
              setTheme(nextTheme[theme]);
            }}
          >
            <Moon strokeWidth={1.5} />
            {t("shell.theme")}
            <span className="ms-auto text-body-small font-normal text-text-muted">{themeLabel}</span>
          </Menu.Item>
          <Menu.Separator className="my-1 border-t border-border" />
          <Menu.Item
            className={itemClass}
            onSelect={() =>
              signOut.mutate(undefined, {
                onSettled: () => router.replace(href("/sign-in")),
              })
            }
          >
            <LogOut strokeWidth={1.5} />
            {t("shell.signOut")}
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
