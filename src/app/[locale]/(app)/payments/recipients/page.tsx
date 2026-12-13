import type { Metadata } from "next";
import { RecipientsPage } from "@/features/payments/recipients-page";

export const metadata: Metadata = { title: "Recipients" };

export default function Page() {
  return <RecipientsPage />;
}
