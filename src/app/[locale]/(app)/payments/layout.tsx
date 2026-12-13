import { PaymentsShell } from "@/features/payments/payments-shell";

export default function PaymentsLayout({ children }: LayoutProps<"/[locale]/payments">) {
  return <PaymentsShell>{children}</PaymentsShell>;
}
