import type { Metadata } from "next";
import { VerificationStatusPage } from "@/features/onboarding/status-page";

export const metadata: Metadata = { title: "Verification status" };

export default function Page() {
  return <VerificationStatusPage />;
}
