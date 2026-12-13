"use client";

import { ArrowLeftRight, CandlestickChart, CreditCard, FileCheck, MessageCircle, Percent, Users, Wallet, type LucideIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { useTranslations } from "use-intl";
import { Button } from "@/components/ui/button";
import { Card, RowIcon } from "@/components/ui/primitives";
import { openChat } from "@/features/chat/store";

const TOPIC_ICONS: Record<string, LucideIcon> = {
  verification: FileCheck,
  accounts: Wallet,
  payments: ArrowLeftRight,
  cards: CreditCard,
  "earn-borrow": Percent,
  trading: CandlestickChart,
  "team-security": Users,
};

export function TopicIcon({ id }: { id: string }) {
  const Icon = TOPIC_ICONS[id] ?? FileCheck;
  return (
    <RowIcon tone="accent">
      <Icon strokeWidth={1.5} />
    </RowIcon>
  );
}

/** Marks every case-insensitive occurrence of `query` in `text`. */
export function Highlight({ text, query }: { text: string; query: string }): ReactNode {
  const needle = query.trim().toLowerCase();
  if (!needle) return text;
  const parts: ReactNode[] = [];
  const lower = text.toLowerCase();
  let from = 0;
  for (let at = lower.indexOf(needle); at !== -1; at = lower.indexOf(needle, from)) {
    parts.push(text.slice(from, at), <mark key={at} className="rounded-sm bg-accent-subtle text-text">{text.slice(at, at + needle.length)}</mark>);
    from = at + needle.length;
  }
  parts.push(text.slice(from));
  return parts.map((p, i) => <Fragment key={i}>{p}</Fragment>);
}

/** The one primary action on help pages: start a conversation with support. */
export function ChatCard({ title }: { title?: string }) {
  const t = useTranslations("help");
  return (
    <Card className="grid gap-4 p-5">
      <div className="flex items-center gap-3">
        <RowIcon tone="accent">
          <MessageCircle strokeWidth={1.5} />
        </RowIcon>
        <div className="grid">
          <h2 className="text-h3">{title ?? t("chatTitle")}</h2>
          <p className="text-body-small text-text-muted">{t("chatTime")}</p>
        </div>
      </div>
      <p className="text-body-small text-text-muted">{t("chatBody")}</p>
      <Button variant="primary" className="justify-self-start" onClick={() => openChat()}>
        {t("startChat")}
      </Button>
    </Card>
  );
}
