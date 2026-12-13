import type { Metadata } from "next";
import { CashAccountPage } from "@/features/accounts/cash-account-page";

export const metadata: Metadata = { title: "Account" };

export default function Page() {
  return <CashAccountPage />;
}
