import type { Metadata } from "next";
import { InvitePage } from "@/features/auth/invite-page";

export const metadata: Metadata = { title: "Join your team" };

export default function Page() {
  return <InvitePage />;
}
