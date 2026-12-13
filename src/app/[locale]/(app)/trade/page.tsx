import type { Metadata } from "next";
import { TradePage } from "@/features/trade/trade-page";

export const metadata: Metadata = { title: "Trade" };

export default function Page() {
  return <TradePage />;
}
