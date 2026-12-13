"use client";

import { useParams } from "next/navigation";
import { HelpTopicPage } from "@/features/help/topic-page";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <HelpTopicPage id={id} />;
}
