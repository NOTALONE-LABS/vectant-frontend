"use client";

import { api } from "@/lib/api/client";
import { useMutation } from "@tanstack/react-query";
import { useApiQuery } from "@/lib/api/queries";

export type HelpBlock = { kind: "p"; text: string } | { kind: "h2"; text: string } | { kind: "steps"; items: string[] };

export interface HelpTopic {
  id: string;
  title: string;
  scope: string;
  count: number;
}

export interface HelpArticleLink {
  slug: string;
  title: string;
  summary: string;
}

export interface HelpHome {
  topics: HelpTopic[];
  faqs: { slug: string; question: string; answer: string }[];
  status: { state: "operational" | "degraded"; checkedAt: string };
}

export interface HelpTopicPage {
  topic: HelpTopic;
  articles: HelpArticleLink[];
}

export interface HelpArticle {
  slug: string;
  topic: { id: string; title: string };
  title: string;
  summary: string;
  body: HelpBlock[];
  updatedAt: string;
  related: HelpArticleLink[];
}

export interface HelpSearchResult {
  slug: string;
  title: string;
  topic: string;
  snippet: string;
}

export const useHelpHome = () => useApiQuery<HelpHome>(["help"], "/help");
export const useHelpTopic = (id: string) => useApiQuery<HelpTopicPage>(["help", "topics", id], `/help/topics/${id}`);
export const useHelpArticle = (slug: string) => useApiQuery<HelpArticle>(["help", "articles", slug], `/help/articles/${slug}`);
export const useHelpSearch = (q: string) =>
  useApiQuery<{ items: HelpSearchResult[] }>(["help", "search", q], q ? `/help/search?q=${encodeURIComponent(q)}` : null);
/** Feedback changes nothing else on screen, so it doesn't refresh other data. */
export const useArticleFeedback = () =>
  useMutation({ mutationFn: (body: { slug: string; helpful: boolean }) => api.post(`/help/articles/${body.slug}/feedback`, { helpful: body.helpful }) });
