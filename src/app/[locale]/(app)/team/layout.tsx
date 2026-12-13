import { TeamLayout } from "@/features/team/team-layout";

export default function Layout({ children }: LayoutProps<"/[locale]/team">) {
  return <TeamLayout>{children}</TeamLayout>;
}
