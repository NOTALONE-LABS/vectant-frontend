import type { Metadata } from "next";
import { TransactionPage } from "@/features/payments/transaction-page";

export const metadata: Metadata = { title: "Transaction" };

export default async function Page({ params }: PageProps<"/[locale]/transactions/[id]">) {
  const { id } = await params;
  return <TransactionPage id={id} />;
}
