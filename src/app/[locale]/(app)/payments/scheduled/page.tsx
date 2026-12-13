import type { Metadata } from "next";
import { ScheduledPage } from "@/features/payments/scheduled-page";

export const metadata: Metadata = { title: "Scheduled payments" };

export default function Page() {
  return <ScheduledPage />;
}
