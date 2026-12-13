"use client";

import { cn } from "@/lib/utils";

/** A pill group for a small set of exclusive choices. Local to Team and Settings until the shared Segmented settles. */
export function Choice<V extends string>({ value, onChange, options, label }: { value: V; onChange: (v: V) => void; options: { value: V; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full gap-0.5 rounded-md border border-border bg-surface p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "h-[34px] min-w-[44px] whitespace-nowrap rounded-[5px] px-3 text-body-small font-medium transition-colors duration-fast",
            o.value === value ? "bg-accent-subtle text-accent-text" : "text-text-muted hover:bg-surface-sunken hover:text-text",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
