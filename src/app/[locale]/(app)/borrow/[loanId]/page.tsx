import type { Metadata } from "next";
import { Suspense } from "react";
import { LoanPage } from "@/features/borrow/loan-page";

export const metadata: Metadata = { title: "Loan" };

/** The loan id is only known at request time, so it is read inside Suspense. */
export default function Page({ params }: PageProps<"/[locale]/borrow/[loanId]">) {
  return <Suspense>{params.then(({ loanId }) => <LoanPage loanId={loanId} />)}</Suspense>;
}
