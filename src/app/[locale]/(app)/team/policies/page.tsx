import type { Metadata } from "next";
import { PoliciesPage } from "@/features/team/policies-page";

export const metadata: Metadata = { title: "Approval rules" };

export default function Page() {
  return <PoliciesPage />;
}
