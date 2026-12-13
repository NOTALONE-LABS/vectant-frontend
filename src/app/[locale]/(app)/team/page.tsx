import type { Metadata } from "next";
import { MembersPage } from "@/features/team/members-page";

export const metadata: Metadata = { title: "Team" };

export default function Page() {
  return <MembersPage />;
}
