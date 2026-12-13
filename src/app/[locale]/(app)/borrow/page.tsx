import type { Metadata } from "next";
import { BorrowPage } from "@/features/borrow/borrow-page";

export const metadata: Metadata = { title: "Borrow" };

export default function Page() {
  return <BorrowPage />;
}
