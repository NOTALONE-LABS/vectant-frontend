import type { Metadata } from "next";
import { BatchNew } from "@/features/payments/batch-new";

export const metadata: Metadata = { title: "New batch payout" };

export default function Page() {
  return <BatchNew />;
}
