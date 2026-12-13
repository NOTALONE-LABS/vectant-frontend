import type { Metadata } from "next";
import { ActivityPage } from "@/features/payments/activity-page";

export const metadata: Metadata = { title: "Payments" };

export default function Page() {
  return <ActivityPage />;
}
