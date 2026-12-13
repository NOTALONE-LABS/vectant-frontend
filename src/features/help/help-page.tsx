"use client";

import * as Accordion from "@radix-ui/react-accordion";
import { BookOpen, ChevronDown, ChevronRight, Mail, Search, X } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { useTranslations } from "use-intl";
import { ErrorState } from "@/components/shared/states";
import { Button, IconButton } from "@/components/ui/button";
import { Card, interactiveCard, RowIcon, Skeleton } from "@/components/ui/primitives";
import { EmptyState } from "@/components/ui/page";
import { toast } from "@/components/ui/toast";
import { openChat } from "@/features/chat/store";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import { useHelpHome, useHelpSearch, type HelpHome } from "./api";
import { ChatCard, Highlight, TopicIcon } from "./parts";

export function HelpPage() {
  const t = useTranslations("help");
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query.trim());

  return (
    <>
      <div className="grid gap-4 pb-2 pt-4">
        <h1 className="text-h1">{t("title")}</h1>
        <div className="relative flex h-[48px] max-w-[560px] items-center rounded-md border border-border-strong bg-surface text-text-muted transition-[border-color,box-shadow] duration-fast focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--color-accent-border)]">
          <Search className="pointer-events-none ms-4 size-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <label htmlFor="help-q" className="sr-only">
            {t("searchLabel")}
          </label>
          <input
            id="help-q"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder={t("searchPlaceholder")}
            className="h-full min-w-0 flex-1 bg-transparent px-3 text-text placeholder:text-text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <IconButton size="sm" className="me-2" aria-label={t("clearSearch")} onClick={() => setQuery("")}>
              <X strokeWidth={1.5} />
            </IconButton>
          )}
        </div>
      </div>
      {deferred ? <SearchResults query={deferred} /> : <Browse />}
    </>
  );
}

function SearchResults({ query }: { query: string }) {
  const t = useTranslations("help");
  const href = useLocalePath();
  const search = useHelpSearch(query);

  if (search.error) return <ErrorState error={search.error} onRetry={search.refetch} />;
  if (!search.data)
    return (
      <Card className="grid gap-5 p-5" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className="grid gap-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </span>
        ))}
      </Card>
    );

  const items = search.data.items;
  if (!items.length)
    return (
      <Card>
        <EmptyState
          title={t("noResultsTitle", { query })}
          body={t("noResultsBody")}
          action={
            <Button variant="primary" onClick={() => openChat()}>
              {t("startChat")}
            </Button>
          }
        />
      </Card>
    );

  return (
    <section className="grid gap-3" aria-live="polite">
      <h2 className="text-body-small text-text-muted">{t("results", { count: items.length, query })}</h2>
      <Card className="overflow-hidden">
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.slug}>
              <Link href={href(`/help/${item.slug}`)} className="grid gap-1 px-4 py-4 transition-colors duration-fast hover:bg-surface-sunken focus-visible:-outline-offset-2 md:px-6">
                <span className="strong">
                  <Highlight text={item.title} query={query} />
                </span>
                <span className="max-w-[68ch] text-body-small text-text-muted">
                  <Highlight text={item.snippet} query={query} />
                </span>
                <span className="text-caption text-text-muted">{item.topic}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}

function Browse() {
  const t = useTranslations("help");
  const home = useHelpHome();

  if (home.error) return <ErrorState error={home.error} onRetry={home.refetch} />;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-6">
        <section className="grid gap-3">
          <h2 className="text-h3">{t("browse")}</h2>
          <Topics home={home.data} />
        </section>
        <section className="grid gap-3">
          <h2 className="text-h3">{t("common")}</h2>
          <Faqs home={home.data} />
        </section>
      </div>
      <aside className="grid content-start gap-4">
        <ChatCard />
        <ContactRows />
        <ServiceStatus home={home.data} />
      </aside>
    </div>
  );
}

function Topics({ home }: { home?: HelpHome }) {
  const t = useTranslations("help");
  const href = useLocalePath();
  const grid = "grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3";
  if (!home)
    return (
      <div className={grid}>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-[76px] rounded-xl" />
        ))}
      </div>
    );
  return (
    <div className={grid}>
      {home.topics.map((topic) => (
        <Link key={topic.id} href={href(`/help/topics/${topic.id}`)} className={cn(interactiveCard, "flex items-center gap-3 p-4")}>
          <TopicIcon id={topic.id} />
          <span className="grid min-w-0">
            <span className="strong">{topic.title}</span>
            <span className="text-body-small text-text-muted">{topic.scope}</span>
          </span>
          <span className="num ms-auto shrink-0 text-body-small text-text-muted" aria-label={t("articleCount", { count: topic.count })}>
            {topic.count}
          </span>
        </Link>
      ))}
    </div>
  );
}

function Faqs({ home }: { home?: HelpHome }) {
  const t = useTranslations("help");
  const href = useLocalePath();
  if (!home) return <Skeleton className="h-[320px] rounded-xl" />;
  return (
    <Card className="overflow-hidden">
      <Accordion.Root type="single" collapsible defaultValue={home.faqs[0]?.slug}>
        {home.faqs.map((faq) => (
          <Accordion.Item key={faq.slug} value={faq.slug} className="border-b border-border last:border-b-0">
            <Accordion.Header>
              <Accordion.Trigger className="group flex min-h-[56px] w-full items-center justify-between gap-4 px-4 py-3 text-start font-medium transition-colors duration-fast hover:bg-surface-sunken focus-visible:-outline-offset-2 md:px-6">
                {faq.question}
                <ChevronDown className="size-5 shrink-0 text-text-muted transition-transform duration-base ease-standard group-data-[state=open]:rotate-180" strokeWidth={1.5} aria-hidden="true" />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content className="grid gap-2 px-4 pb-4 md:px-6">
              <p className="max-w-[68ch] text-text-muted">{faq.answer}</p>
              <Link href={href(`/help/${faq.slug}`)} className="w-fit text-body-small font-medium text-accent-text hover:underline">
                {t("readMore")}
              </Link>
            </Accordion.Content>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    </Card>
  );
}

function ContactRows() {
  const t = useTranslations("help");
  const rows = [
    { icon: Mail, title: t("emailTitle"), body: t("emailBody"), toast: t("emailToast") },
    { icon: BookOpen, title: t("guidesTitle"), body: t("guidesBody"), toast: t("guidesToast") },
  ];
  return (
    <Card className="divide-y divide-border overflow-hidden">
      {rows.map(({ icon: Icon, ...row }) => (
        <button
          key={row.title}
          type="button"
          onClick={() => toast(row.toast)}
          className="flex w-full items-center gap-3 px-4 py-3 text-start transition-colors duration-fast hover:bg-surface-sunken focus-visible:-outline-offset-2"
        >
          <RowIcon>
            <Icon strokeWidth={1.5} />
          </RowIcon>
          <span className="grid min-w-0 flex-1">
            <span className="strong">{row.title}</span>
            <span className="text-body-small text-text-muted">{row.body}</span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
        </button>
      ))}
    </Card>
  );
}

function ServiceStatus({ home }: { home?: HelpHome }) {
  const t = useTranslations("help");
  const format = useFormat();
  if (!home) return <Skeleton className="h-[64px] rounded-xl" />;
  const ok = home.status.state === "operational";
  return (
    <Card className="flex items-center gap-3 p-4">
      <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", ok ? "bg-positive shadow-[0_0_0_3px_var(--color-positive-subtle)]" : "bg-warning")} />
      <span className="grid">
        <span className="strong text-body-small">{ok ? t("statusOk") : t("statusDegraded")}</span>
        <span className="text-caption text-text-muted">{t("checked", { time: format.time(home.status.checkedAt) })}</span>
      </span>
    </Card>
  );
}
