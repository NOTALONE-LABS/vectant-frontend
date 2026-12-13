import type { Metadata } from "next";
import { Suspense } from "react";
import { EmailCodePage } from "@/features/auth/verify-pages";

export const metadata: Metadata = { title: "Check your email" };

export default function Page() {
  return (
    <Suspense>
      <EmailCodePage />
    </Suspense>
  );
}
