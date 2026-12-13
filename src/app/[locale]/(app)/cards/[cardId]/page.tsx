import type { Metadata } from "next";
import { CardDetail } from "@/features/cards/card-detail";

export const metadata: Metadata = { title: "Card" };

/** The sample cards are prerendered; cards issued later render on first visit. */
export function generateStaticParams() {
  return ["c1", "c2", "c3", "c4"].map((cardId) => ({ cardId }));
}

export default async function Page({ params }: PageProps<"/[locale]/cards/[cardId]">) {
  const { cardId } = await params;
  return <CardDetail cardId={cardId} />;
}
