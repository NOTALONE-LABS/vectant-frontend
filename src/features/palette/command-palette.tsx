"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import {
  ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Bell, Building2, CheckCheck, CircleHelp, CornerDownLeft, Globe, MessageCircle, Moon,
  RefreshCw, ScanLine, Search, ShieldCheck, SlidersHorizontal, UserPlus, Users, type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { Avatar } from "@/components/ui/primitives";
import { openChat } from "@/features/chat/store";
import { openMoveFlow } from "@/features/move/store";
import { useLanguage } from "@/features/settings/use-language";
import { NAV, NAV_GROUPS } from "@/features/shell/nav";
import { useNav } from "@/features/shell/use-nav";
import { openInvite } from "@/features/team/store";
import { useAccess } from "@/lib/access";
import { useRecipients } from "@/lib/api/queries";
import type { Permission, Product } from "@/lib/api/types";
import { useLocalePath } from "@/lib/i18n/navigation";
import { useTheme } from "@/lib/theme";
import { cn, initials } from "@/lib/utils";
import { usePalette } from "./store";

type Group = "actions" | "goTo" | "recipients" | "preferences";

interface Command {
  id: string;
  group: Group;
  label: string;
  hint?: string;
  icon?: LucideIcon;
  avatar?: string;
  keywords?: string;
  run: () => void;
}

const GROUP_ORDER: Group[] = ["actions", "recipients", "goTo", "preferences"];

/** Command palette (⌘K): jump anywhere, start an action, or pay a recipient. Only offers what this member can do. */
export function CommandPalette() {
  const t = useTranslations();
  const { open, setOpen } = usePalette();
  const router = useRouter();
  const href = useLocalePath();
  const { can, isAvailable } = useAccess();
  const { visible } = useNav();
  const { theme, setTheme } = useTheme();
  const { toggle: toggleLanguage } = useLanguage();
  const recipients = useRecipients();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  // ⌘K / Ctrl+K anywhere in the app.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!usePalette.getState().open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  const commands = useMemo<Command[]>(() => {
    const allowed = (permission?: Permission, product?: Product) => (!permission || can(permission)) && (!product || isAvailable(product));
    const go = (path: string) => () => router.push(href(path));
    const list: Command[] = [];
    const action = (id: string, icon: LucideIcon, label: string, run: () => void, permission?: Permission, product?: Product, keywords?: string) => {
      if (allowed(permission, product)) list.push({ id, group: "actions", icon, label, run, keywords });
    };

    action("send", ArrowUpRight, t("launcher.send"), () => openMoveFlow({ kind: "send" }), "payments.initiate", "payments", t("palette.keywords.send"));
    action("transfer", ArrowLeftRight, t("launcher.transfer"), () => openMoveFlow({ kind: "transfer" }), "accounts.manage", "accounts");
    action("convert", RefreshCw, t("launcher.convert"), () => openMoveFlow({ kind: "convert" }), "accounts.manage", "accounts", t("palette.keywords.convert"));
    action("receive", ArrowDownLeft, t("launcher.receive"), () => openMoveFlow({ kind: "receive" }), "accounts.view", "accounts", t("palette.keywords.receive"));
    action("scan", ScanLine, t("launcher.scan"), () => openMoveFlow({ kind: "scan" }), "payments.initiate", "qrPay");
    action("addRecipient", UserPlus, t("palette.addRecipient"), () => openMoveFlow({ kind: "addRecipient" }), "payments.initiate", "payments");
    action("invite", Users, t("palette.invite"), () => {
      router.push(href("/team"));
      openInvite();
    }, "team.manage");
    action("help", MessageCircle, t("palette.chat"), () => openChat(), undefined, undefined, t("palette.keywords.help"));

    for (const group of NAV_GROUPS) {
      for (const id of group.items) {
        if (visible(id)) list.push({ id: `nav-${id}`, group: "goTo", icon: NAV[id].icon, label: t(`nav.${id}`), run: go(NAV[id].href) });
      }
    }
    const page = (id: string, icon: LucideIcon, label: string, path: string, permission?: Permission, hint?: string) => {
      if (allowed(permission)) list.push({ id, group: "goTo", icon, label, hint, run: go(path) });
    };
    page("approvals", CheckCheck, t("palette.approvals"), "/payments/approvals", "payments.approve", t("nav.payments"));
    page("team", NAV.team.icon, t("nav.team"), "/team", "team.view");
    page("roles", Users, t("team.tabs.roles"), "/team/roles", "team.view", t("nav.team"));
    page("policies", ShieldCheck, t("team.tabs.policies"), "/team/policies", "team.view", t("nav.team"));
    page("audit", Users, t("team.tabs.audit"), "/team/audit", "team.view", t("nav.team"));
    page("business", Building2, t("settings.sections.business.title"), "/settings/business", "settings.view", t("nav.settings"));
    page("security", ShieldCheck, t("settings.sections.security.title"), "/settings/security", "settings.view", t("nav.settings"));
    page("notifications", Bell, t("settings.sections.notifications.title"), "/settings/notifications", "settings.view", t("nav.settings"));
    page("preferences", SlidersHorizontal, t("settings.sections.preferences.title"), "/settings/preferences", "settings.view", t("nav.settings"));
    page("helpCentre", CircleHelp, t("nav.help"), "/help");

    list.push({ id: "language", group: "preferences", icon: Globe, label: t("palette.language"), hint: t("shell.languageName"), keywords: "language 语言 english 中文", run: toggleLanguage });
    list.push({
      id: "theme",
      group: "preferences",
      icon: Moon,
      label: t("palette.theme"),
      hint: t(`shell.theme${theme === "light" ? "Light" : theme === "dark" ? "Dark" : "System"}`),
      keywords: "dark light theme 主题 深色 浅色",
      run: () => setTheme(theme === "light" ? "dark" : theme === "dark" ? "system" : "light"),
    });

    if (can("payments.initiate")) {
      for (const r of recipients.data?.items ?? []) {
        list.push({ id: `r-${r.id}`, group: "recipients", avatar: initials(r.name), label: t("palette.sendTo", { name: r.name }), keywords: `${r.name} ${r.email ?? ""}`, run: () => openMoveFlow({ kind: "send", recipientId: r.id }) });
      }
    }
    return list;
  }, [t, can, isAvailable, visible, router, href, theme, setTheme, toggleLanguage, recipients.data]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    // Recipients only appear when you type, so the empty palette stays short.
    const matching = commands.filter((c) => (q ? `${c.label} ${c.hint ?? ""} ${c.keywords ?? ""}`.toLowerCase().includes(q) : c.group !== "recipients"));
    return GROUP_ORDER.flatMap((g) => matching.filter((c) => c.group === g).slice(0, g === "recipients" ? 5 : undefined));
  }, [commands, query]);

  const close = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setQuery("");
      setActive(0);
    }
  };
  const run = (c: Command) => {
    close(false);
    c.run();
  };

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!results.length) return;
      setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      run(results[active]);
    }
  };

  let lastGroup: Group | undefined;

  return (
    <RadixDialog.Root open={open} onOpenChange={close}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-modal grid animate-fade place-items-start justify-items-center bg-overlay px-3 pt-3 md:pt-[12vh]">
          <RadixDialog.Content
            aria-describedby={undefined}
            onKeyDown={onKeyDown}
            className="flex max-h-[min(560px,calc(100%-24px))] w-full max-w-[600px] animate-rise flex-col overflow-hidden rounded-2xl border border-border bg-surface-raised shadow-lg"
          >
            <RadixDialog.Title className="sr-only">{t("palette.title")}</RadixDialog.Title>
            <div className="flex items-center gap-3 border-b border-border px-4">
              <Search className="size-5 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
              <input
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                placeholder={t("palette.placeholder")}
                role="combobox"
                aria-expanded="true"
                aria-controls="palette-list"
                aria-activedescendant={results[active] ? `palette-${results[active].id}` : undefined}
                aria-label={t("palette.title")}
                className="h-[56px] min-w-0 flex-1 bg-transparent text-body text-text outline-none placeholder:text-text-muted"
              />
              <kbd className="hidden rounded-xs border border-border px-1.5 py-[1px] font-sans text-caption text-text-muted md:inline">Esc</kbd>
            </div>
            <div ref={listRef} id="palette-list" role="listbox" aria-label={t("palette.title")} className="min-h-0 flex-1 overflow-y-auto p-2">
              {results.length === 0 ? (
                <p className="px-3 py-8 text-center text-body-small text-text-muted">{t("palette.empty", { query: query.trim() })}</p>
              ) : (
                results.map((c, i) => {
                  const heading = c.group !== lastGroup ? c.group : undefined;
                  lastGroup = c.group;
                  const Icon = c.icon;
                  return (
                    <div key={c.id} role="presentation">
                      {heading && <p className="px-3 pb-1 pt-3 text-caption text-text-muted first:pt-1" role="presentation">{t(`palette.groups.${heading}`)}</p>}
                      <div
                        id={`palette-${c.id}`}
                        role="option"
                        aria-selected={i === active}
                        data-index={i}
                        onMouseMove={() => i !== active && setActive(i)}
                        onClick={() => run(c)}
                        className={cn("flex min-h-[44px] cursor-pointer items-center gap-3 rounded-md px-3", i === active && "bg-surface-sunken")}
                      >
                        {c.avatar ? (
                          <Avatar className="size-6 text-[10px]">{c.avatar}</Avatar>
                        ) : (
                          Icon && <Icon className="size-[18px] shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
                        )}
                        <span className="min-w-0 flex-1 truncate">{c.label}</span>
                        {c.hint && <span className="shrink-0 text-body-small text-text-muted">{c.hint}</span>}
                        {i === active && <CornerDownLeft className="size-4 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden="true" />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <div className="hidden items-center gap-4 border-t border-border px-4 py-2 text-caption text-text-muted md:flex">
              <span>{t("palette.footerMove")}</span>
              <span>{t("palette.footerRun")}</span>
            </div>
          </RadixDialog.Content>
        </RadixDialog.Overlay>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
