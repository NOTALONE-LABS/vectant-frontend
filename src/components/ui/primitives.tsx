import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={cn("rounded-xl border border-border bg-surface", className)} {...props} />;
}

export function CardHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3 pt-5 md:px-6">
      <h2 className="text-h3">{title}</h2>
      {children}
    </div>
  );
}

/** Classes for a card that is one clickable target. */
export const interactiveCard =
  "rounded-xl border border-border bg-surface text-start transition-[border-color,box-shadow] duration-fast ease-standard hover:border-border-strong hover:shadow-sm";

export function Badge({ children, tone = "accent", label }: { children: ReactNode; tone?: "accent" | "brand"; label?: string }) {
  return (
    <span
      aria-label={label}
      className={cn(
        "num inline-grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-semibold leading-none",
        tone === "accent" ? "bg-accent text-accent-foreground" : "bg-brand-foreground text-brand",
      )}
    >
      {typeof children === "number" && children > 99 ? "99+" : children}
    </span>
  );
}

export function Avatar({ children, tone = "accent", className }: { children: ReactNode; tone?: "accent" | "brand"; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full text-[12px] font-semibold",
        tone === "accent" ? "bg-accent-subtle text-accent-text" : "bg-[rgb(255_255_255/0.16)] text-brand-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

type ChipVariant = "neutral" | "positive" | "negative" | "warning" | "info" | "accent";

const chipVariants: Record<ChipVariant, string> = {
  neutral: "border-border bg-surface text-text-muted",
  positive: "border-positive-border bg-positive-subtle text-positive",
  negative: "border-negative-border bg-negative-subtle text-negative",
  warning: "border-warning-border bg-warning-subtle text-warning",
  info: "border-info-border bg-info-subtle text-info",
  accent: "border-accent-border bg-accent-subtle text-accent-text",
};

/** Status chip. Non-neutral chips carry an icon so colour is never the only signal. */
export function Chip({ variant = "neutral", icon, children }: { variant?: ChipVariant; icon?: ReactNode; children: ReactNode }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full border px-2 text-caption [&_svg]:size-3", chipVariants[variant])}>
      {icon}
      {children}
    </span>
  );
}

type IconTone = "neutral" | "warning" | "negative" | "accent";
const iconTones: Record<IconTone, string> = {
  neutral: "bg-surface-sunken text-text-muted",
  warning: "bg-warning-subtle text-warning",
  negative: "bg-negative-subtle text-negative",
  accent: "bg-accent-subtle text-accent-text",
};

/** The 40 px circle that leads a list row. */
export function RowIcon({ tone = "neutral", children }: { tone?: IconTone; children: ReactNode }) {
  return <span className={cn("grid size-10 shrink-0 place-items-center rounded-full [&_svg]:size-5", iconTones[tone])}>{children}</span>;
}

/** Circular mark for a currency, jurisdiction or chain. Placeholder lettering until artwork is licensed. */
export function CodeMark({ code, size = "md" }: { code: string; size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full border border-border bg-surface-sunken font-semibold text-text-muted",
        size === "md" ? "size-10 text-[12px]" : "size-6 text-[9px]",
        code.length > 3 && "text-[10px]",
      )}
    >
      {code}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("block animate-shimmer rounded-sm bg-surface-sunken", className)} />;
}
