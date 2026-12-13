import type { Metadata } from "next";
import { BusinessPage } from "@/features/settings/business-page";

export const metadata: Metadata = { title: "Business profile" };

export default function Page() {
  return <BusinessPage />;
}
