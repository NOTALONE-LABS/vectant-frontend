import type { Metadata } from "next";
import { Suspense } from "react";
import { MarketPage, MarketSkeleton } from "@/features/trade/market-page";

export const metadata: Metadata = { title: "Trade" };

/** The symbol comes from the URL, so the page streams in behind a skeleton. */
export default function Page() {
  return (
    <Suspense fallback={<MarketSkeleton />}>
      <MarketPage />
    </Suspense>
  );
}
