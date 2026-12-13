"use client";

import { Clock } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "use-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { useLocalePath } from "@/lib/i18n/navigation";
import type { NavId } from "./nav";

/** Stands in for an area that is not built yet, so navigation never dead-ends. */
export function SectionPlaceholder({ section }: { section: NavId }) {
  const t = useTranslations();
  const href = useLocalePath();
  return (
    <Card className="grid justify-items-center gap-3 px-6 py-16 text-center">
      <span className="grid size-[56px] place-items-center rounded-full bg-accent-subtle text-accent-text">
        <Clock className="size-6" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <h1 className="text-h2">{t(`nav.${section}`)}</h1>
      <p className="max-w-[44ch] text-text-muted">{t("shell.placeholderBody")}</p>
      <Button asChild>
        <Link href={href("/home")}>{t("shell.backHome")}</Link>
      </Button>
    </Card>
  );
}
