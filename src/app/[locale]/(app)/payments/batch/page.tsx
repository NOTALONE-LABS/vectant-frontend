import type { Metadata } from "next";
import { BatchesPage } from "@/features/payments/batches-page";

export const metadata: Metadata = { title: "Batch payouts" };

export default function Page() {
  return <BatchesPage />;
}
