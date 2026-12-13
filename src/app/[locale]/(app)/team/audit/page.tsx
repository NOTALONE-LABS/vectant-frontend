import type { Metadata } from "next";
import { AuditPage } from "@/features/team/audit-page";

export const metadata: Metadata = { title: "Activity log" };

export default function Page() {
  return <AuditPage />;
}
