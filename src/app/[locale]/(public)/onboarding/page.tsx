import type { Metadata } from "next";
import { Suspense } from "react";
import { OnboardingWizard } from "@/features/onboarding/wizard";

export const metadata: Metadata = { title: "Verify your business" };

export default function Page() {
  return (
    <Suspense>
      <OnboardingWizard />
    </Suspense>
  );
}
