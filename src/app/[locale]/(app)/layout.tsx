import { AppShell } from "@/features/shell/app-shell";

export default function AppLayout({ children }: LayoutProps<"/[locale]">) {
  return <AppShell>{children}</AppShell>;
}
