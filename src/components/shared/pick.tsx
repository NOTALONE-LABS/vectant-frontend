"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PickGroupProps<V extends string> {
  value: V | undefined;
  onChange: (value: V) => void;
  label: string;
  options: { value: V; title: ReactNode; detail?: ReactNode; lead?: ReactNode; end?: ReactNode }[];
  className?: string;
}

/** Radio cards. Arrow keys move between options, as in a native radio group. */
export function PickGroup<V extends string>({ value, onChange, label, options, className }: PickGroupProps<V>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const dir = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + options.length) % options.length;
    refs.current[next]?.focus();
    onChange(options[next].value);
  };
  const focusIndex = Math.max(0, options.findIndex((o) => o.value === value));

  return (
    <div role="radiogroup" aria-label={label} className={cn("grid grid-cols-[minmax(0,1fr)] gap-2", className)}>
      {options.map((o, i) => (
        <PickCard
          key={o.value}
          ref={(el) => {
            refs.current[i] = el;
          }}
          checked={o.value === value}
          onSelect={() => onChange(o.value)}
          onKeyDown={(e) => onKey(e, i)}
          tabIndex={i === focusIndex ? 0 : -1}
          {...o}
        />
      ))}
    </div>
  );
}

interface PickCardProps {
  checked: boolean;
  onSelect: () => void;
  title: ReactNode;
  detail?: ReactNode;
  lead?: ReactNode;
  end?: ReactNode;
  tabIndex?: number;
  onKeyDown?: (e: KeyboardEvent) => void;
  ref?: React.Ref<HTMLButtonElement>;
}

export function PickCard({ checked, onSelect, title, detail, lead, end, tabIndex, onKeyDown, ref }: PickCardProps) {
  return (
    <button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={checked}
      tabIndex={tabIndex}
      onClick={onSelect}
      onKeyDown={onKeyDown}
      className={cn(
        "flex min-h-16 w-full items-center gap-3 rounded-lg border bg-surface px-4 py-3 text-start transition-[border-color,box-shadow,background-color] duration-fast",
        checked ? "border-accent bg-accent-subtle shadow-[0_0_0_1px_var(--color-accent)]" : "border-border hover:border-border-strong",
      )}
    >
      <span aria-hidden="true" className={cn("grid size-5 shrink-0 place-items-center rounded-full border-[1.5px]", checked ? "border-accent" : "border-border-strong")}>
        {checked && <span className="size-[10px] rounded-full bg-accent" />}
      </span>
      {lead}
      <span className="min-w-0 flex-1">
        <span className="strong block truncate">{title}</span>
        {detail && <span className="block truncate text-body-small text-text-muted">{detail}</span>}
      </span>
      {end && <span className="shrink-0 text-end">{end}</span>}
    </button>
  );
}
