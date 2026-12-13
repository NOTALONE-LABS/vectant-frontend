import { PublicFrame } from "@/features/auth/public-frame";

export default function AuthLayout({ children }: LayoutProps<"/[locale]">) {
  return <PublicFrame>{children}</PublicFrame>;
}
