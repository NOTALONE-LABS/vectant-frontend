"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "use-intl";
import { ErrorState, NotFoundState } from "@/components/shared/states";
import { Card, Skeleton } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page";
import { ApiError } from "@/lib/api/client";
import { useLocalePath } from "@/lib/i18n/navigation";
import { useHelpTopic } from "./api";
import { ChatCard, TopicIcon } from "./parts";

/** One topic's articles. Not drawn in the design; follows the article template's breadcrumb and reading width. */
export function HelpTopicPage({ id }: { id: string }) {
  const t = useTranslations("help");
  const href = useLocalePath();
  const topic = useHelpTopic(id);

  if (topic.error instanceof ApiError && topic.error.status === 404) return <NotFoundState />;
  if (topic.error) return <ErrorState error={topic.error} onRetry={topic.refetch} />;

  return (
    <div className="grid max-w-reading gap-6">
      <PageHeader
        back={{ href: "/help", label: t("helpCentre") }}
        title={topic.data ? topic.data.topic.title : <Skeleton className="h-8 w-[240px]" />}
      />
      {topic.data && (
        <div className="-mt-3 flex items-center gap-3 text-text-muted">
          <TopicIcon id={id} />
          <span>{topic.data.topic.scope}</span>
        </div>
      )}
      <section className="grid gap-3">
        <h2 className="text-h3">{t("articles")}</h2>
        <Card className="overflow-hidden">
          {topic.data ? (
            <ul className="divide-y divide-border">
              {topic.data.articles.map((a) => (
                <li key={a.slug}>
                  <Link href={href(`/help/${a.slug}`)} className="flex items-center gap-3 px-4 py-4 transition-colors duration-fast hover:bg-surface-sunken focus-visible:-outline-offset-2 md:px-6">
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <span className="strong">{a.title}</span>
                      <span className="line-clamp-2 text-body-small text-text-muted">{a.summary}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="grid gap-5 p-5">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          )}
        </Card>
      </section>
      <ChatCard title={t("stillNeedHelp")} />
    </div>
  );
}
