import { notFound } from "next/navigation";
import { PLACEHOLDER_SECTIONS, type NavId } from "@/features/shell/nav";
import { SectionPlaceholder } from "@/features/shell/section-placeholder";
import { locales } from "@/lib/i18n/config";

export function generateStaticParams() {
  return locales.flatMap((locale) => PLACEHOLDER_SECTIONS.map((section) => ({ locale, section })));
}

export default async function Page({ params }: PageProps<"/[locale]/[section]">) {
  const { section } = await params;
  if (!(PLACEHOLDER_SECTIONS as string[]).includes(section)) notFound();
  return <SectionPlaceholder section={section as NavId} />;
}
