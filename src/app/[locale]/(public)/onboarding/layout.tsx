import { OnboardingFrame } from "@/features/onboarding/onboarding-frame";

export default function OnboardingLayout({ children }: LayoutProps<"/[locale]">) {
  return <OnboardingFrame>{children}</OnboardingFrame>;
}
