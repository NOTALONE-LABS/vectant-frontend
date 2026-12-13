import type { Metadata } from "next";
import { Suspense } from "react";
import { SecondFactorPage } from "@/features/auth/verify-pages";

export const metadata: Metadata = { title: "Two-step verification" };

export default function Page() {
  return (
    <Suspense>
      <SecondFactorPage />
    </Suspense>
  );
}
