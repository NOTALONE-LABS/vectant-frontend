import type { Metadata } from "next";
import { WalletPage } from "@/features/accounts/wallet-page";

export const metadata: Metadata = { title: "Wallet" };

export default function Page() {
  return <WalletPage />;
}
