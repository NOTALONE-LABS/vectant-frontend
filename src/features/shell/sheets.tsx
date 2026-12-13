"use client";

import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ChevronRight, RefreshCw, ScanLine, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "use-intl";
import { Dialog } from "@/components/ui/dialog";
import { Badge, RowIcon } from "@/components/ui/primitives";
import { openMoveFlow } from "@/features/move/store";
import { useAccess } from "@/lib/access";
import { useMe } from "@/lib/api/queries";
import { useLocalePath } from "@/lib/i18n/navigation";
import { MORE_ITEMS, NAV } from "./nav";
import { useShell } from "./store";
import { useNav } from "./use-nav";

const rowClass = "flex min-h-16 w-full items-center gap-3 rounded-lg px-4 py-3 text-start transition-colors duration-fast ease-standard hover:bg-surface-sunken";

type Action = "send" | "transfer" | "convert" | "receive" | "scan";
const ACTIONS: { id: Action; icon: LucideIcon }[] = [
  { id: "send", icon: ArrowUpRight },
  { id: "transfer", icon: ArrowLeftRight },
  { id: "convert", icon: RefreshCw },
  { id: "receive", icon: ArrowDownLeft },
  { id: "scan", icon: ScanLine },
];

/** The single entry point for moving funds. */
export function MoveMoneyLauncher() {
  const t = useTranslations();
  const { isAvailable } = useAccess();
  const { launcherOpen, setLauncherOpen } = useShell();
  const actions = ACTIONS.filter((a) => a.id !== "scan" || isAvailable("qrPay"));

  return (
    <Dialog open={launcherOpen} onOpenChange={setLauncherOpen} title={t("shell.moveMoney")}>
      <div className="grid gap-0.5 p-2">
        {actions.map(({ id, icon: Icon }) => (
          <button
            key={id}
            className={rowClass}
            onClick={() => {
              setLauncherOpen(false);
              openMoveFlow({ kind: id });
            }}
          >
            <RowIcon tone={id === "send" ? "accent" : "neutral"}>
              <Icon strokeWidth={1.5} />
            </RowIcon>
            <span className="min-w-0 flex-1">
              <span className="strong block truncate">{t(`launcher.${id}`)}</span>
              <span className="block text-body-small text-text-muted">{t(`launcher.${id}Hint`)}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
          </button>
        ))}
      </div>
    </Dialog>
  );
}

/** Mobile: the destinations that do not fit in the tab bar. */
export function MoreSheet() {
  const t = useTranslations();
  const href = useLocalePath();
  const { data: me } = useMe();
  const { filter } = useNav();
  const { moreOpen, setMoreOpen } = useShell();
  const waiting = me?.counts.approvalsWaiting ?? 0;

  return (
    <Dialog open={moreOpen} onOpenChange={setMoreOpen} title={t("nav.more")}>
      <div className="grid gap-0.5 p-2">
        {filter(MORE_ITEMS).map((id) => {
          const Icon = NAV[id].icon;
          return (
            <Link key={id} href={href(NAV[id].href)} className={rowClass} onClick={() => setMoreOpen(false)}>
              <RowIcon>
                <Icon strokeWidth={1.5} />
              </RowIcon>
              <span className="strong min-w-0 flex-1 truncate">{t(`nav.${id}`)}</span>
              {id === "payments" && waiting > 0 && <Badge label={t("nav.waiting", { count: waiting })}>{waiting}</Badge>}
              <ChevronRight className="size-4 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
            </Link>
          );
        })}
      </div>
    </Dialog>
  );
}
