"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useLocalePath } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

/** Page title row: optional back link above, actions at the end. */
export function PageHeader({ title, back, actions, meta, className }: { title: ReactNode; back?: { href: string; label: string }; actions?: ReactNode; meta?: ReactNode; className?: string }) {
  const href = useLocalePath();
  return (
    <div className={cn("grid gap-2", className)}>
      {back && (
        <Link href={href(back.href)} className="-ms-1 inline-flex min-h-8 w-fit items-center gap-1 rounded-sm pe-2 font-medium text-text-muted hover:text-text">
          <ChevronLeft className="size-4" strokeWidth={1.5} aria-hidden="true" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <h1 className="text-h1 [overflow-wrap:anywhere]">{title}</h1>
          {meta}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/** Points-and-vectors illustration: a dashed baseline, one accent path with one turn, one destination point. */
export function EmptyIllustration() {
  return (
    <svg viewBox="0 0 120 80" className="h-16 w-24" aria-hidden="true">
      <line x1="8" y1="64" x2="112" y2="64" stroke="var(--color-border-strong)" strokeWidth="1.5" strokeDasharray="3 5" />
      <circle cx="20" cy="64" r="3.5" fill="var(--color-surface)" stroke="var(--color-text-muted)" strokeWidth="1.5" />
      <path d="M20 64 L56 40 L96 22" fill="none" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="96" cy="22" r="5" fill="var(--color-accent)" />
    </svg>
  );
}

/** One sentence that explains the feature and one action that starts it. */
export function EmptyState({ title, body, action, className }: { title: ReactNode; body?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("grid justify-items-center gap-3 px-6 py-12 text-center", className)}>
      <EmptyIllustration />
      <div className="grid gap-1">
        <p className="strong">{title}</p>
        {body && <p className="max-w-[44ch] text-body-small text-text-muted">{body}</p>}
      </div>
      {action}
    </div>
  );
}
