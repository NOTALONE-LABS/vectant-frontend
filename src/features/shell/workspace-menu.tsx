"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { ChevronsUpDown, CircleHelp, Globe, LogOut, Moon, SlidersHorizontal, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useLocale, useTranslations } from "use-intl";
import { toast } from "@/components/ui/toast";
import { LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";
import { swapLocale, useLocalePath } from "@/lib/i18n/navigation";
import { useTheme, type ThemeChoice } from "@/lib/theme";
import { useNav } from "./use-nav";

const itemClass =
  "flex h-[36px] w-full cursor-pointer select-none items-center gap-3 rounded-md px-3 font-medium text-text outline-none data-[highlighted]:bg-surface-sunken [&_svg]:size-5 [&_svg]:text-text-muted";

const nextTheme: Record<ThemeChoice, ThemeChoice> = { light: "dark", dark: "system", system: "light" };

/** Business, team, settings, language, theme and sign out. Opens upward from the foot of the sidebar. */
export function WorkspaceMenu({ children, side = "top" }: { children: ReactNode; side?: "top" | "right" }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();
  const href = useLocalePath();
  const { visible } = useNav();
  const { theme, setTheme } = useTheme();

  const switchLanguage = () => {
    const next: Locale = locale === "en" ? "zh" : "en";
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    router.replace(swapLocale(pathname, locale, next));
  };
  const themeLabel = { light: t("shell.themeLight"), dark: t("shell.themeDark"), system: t("shell.themeSystem") }[theme];
  const soon = () => toast(t("common.comingSoon"));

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
          <Menu.Item className={itemClass} onSelect={soon}>
            <ChevronsUpDown strokeWidth={1.5} />
            {t("shell.switchBusiness")}
          </Menu.Item>
          <Menu.Separator className="my-1 border-t border-border" />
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
          <Menu.Item className={itemClass} onSelect={soon}>
            <LogOut strokeWidth={1.5} />
            {t("shell.signOut")}
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
