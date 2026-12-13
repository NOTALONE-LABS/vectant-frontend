import type { Metadata } from "next";
import { BatchPage } from "@/features/payments/batch-page";

export const metadata: Metadata = { title: "Batch payout" };

export default async function Page({ params }: PageProps<"/[locale]/payments/batch/[id]">) {
  const { id } = await params;
  return <BatchPage id={id} />;
}
