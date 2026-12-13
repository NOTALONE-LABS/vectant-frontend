import type { Metadata } from "next";
import { RecipientPage } from "@/features/payments/recipient-page";

export const metadata: Metadata = { title: "Recipient" };

export default async function Page({ params }: PageProps<"/[locale]/payments/recipients/[id]">) {
  const { id } = await params;
  return <RecipientPage id={id} />;
}
