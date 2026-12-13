"use client";

import { useParams } from "next/navigation";
import { HelpArticlePage } from "@/features/help/article-page";

export default function Page() {
  const { slug } = useParams<{ slug: string }>();
  return <HelpArticlePage slug={slug} />;
}
