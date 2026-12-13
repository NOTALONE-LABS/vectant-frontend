"use client";

import { ThumbsDown, ThumbsUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { ErrorState, NotFoundState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page";
import { ApiError } from "@/lib/api/client";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { useArticleFeedback, useHelpArticle, type HelpBlock } from "./api";
import { ChatCard } from "./parts";

/** Article template: breadcrumb to the topic, title, body at reading width, feedback, then chat. */
export function HelpArticlePage({ slug }: { slug: string }) {
  const t = useTranslations("help");
  const format = useFormat();
  const href = useLocalePath();
  const article = useHelpArticle(slug);

  if (article.error instanceof ApiError && article.error.status === 404) return <NotFoundState />;
  if (article.error) return <ErrorState error={article.error} onRetry={article.refetch} />;

  const a = article.data;
  return (
    <article className="grid max-w-reading gap-6">
      <PageHeader
        back={a ? { href: `/help/topics/${a.topic.id}`, label: a.topic.title } : { href: "/help", label: t("helpCentre") }}
        title={a ? a.title : <Skeleton className="h-8 w-[320px]" />}
      />
      {a ? (
        <>
          <p className="-mt-3 text-body-small text-text-muted">{t("updated", { date: format.day(a.updatedAt) })}</p>
          <div className="grid gap-4">
            <p className="strong">{a.summary}</p>
            {a.body.map((block, i) => (
              <Block key={i} block={block} />
            ))}
          </div>
          <Feedback key={slug} slug={slug} />
          {a.related.length > 0 && (
            <section className="grid gap-2">
              <h2 className="text-h3">{t("related", { topic: a.topic.title })}</h2>
              <ul className="grid gap-1">
                {a.related.map((r) => (
                  <li key={r.slug}>
                    <Link href={href(`/help/${r.slug}`)} className="font-medium text-accent-text hover:underline">
                      {r.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      ) : (
        <div className="grid gap-3" aria-busy="true">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      )}
      <ChatCard title={t("stillNeedHelp")} />
    </article>
  );
}

function Block({ block }: { block: HelpBlock }) {
  if (block.kind === "h2") return <h2 className="mt-2 text-h3">{block.text}</h2>;
  if (block.kind === "steps")
    return (
      <ol className="grid list-decimal gap-2 ps-6 marker:text-text-muted">
        {block.items.map((item, i) => (
          <li key={i} className="ps-1">
            {item}
          </li>
        ))}
      </ol>
    );
  return <p>{block.text}</p>;
}

function Feedback({ slug }: { slug: string }) {
  const t = useTranslations("help");
  const feedback = useArticleFeedback();
  const [answer, setAnswer] = useState<boolean | null>(null);
  const give = (helpful: boolean) => {
    setAnswer(helpful);
    feedback.mutate({ slug, helpful });
  };

  return (
    <Card className="flex min-h-[64px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-5">
      {answer === null ? (
        <>
          <span className="strong">{t("helpful")}</span>
          <span className="flex gap-2">
            <Button size="sm" onClick={() => give(true)}>
              <ThumbsUp strokeWidth={1.5} />
              {t("yes")}
            </Button>
            <Button size="sm" onClick={() => give(false)}>
              <ThumbsDown strokeWidth={1.5} />
              {t("no")}
            </Button>
          </span>
        </>
      ) : (
        <p role="status" className="text-body-small text-text-muted">
          {answer ? t("thanksYes") : t("thanksNo")}
        </p>
      )}
    </Card>
  );
}
