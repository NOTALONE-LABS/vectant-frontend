"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

/** Six boxes for a one-time code. Typing moves along; pasting fills them all. Calls `onComplete` when full. */
export function CodeInput({ value, onChange, onComplete, label, invalid, disabled }: { value: string[]; onChange: (v: string[]) => void; onComplete: (code: string) => void; label: string; invalid?: boolean; disabled?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const set = (i: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (clean.length > 1) {
      const next = clean.slice(0, 6).padEnd(6, " ").split("").map((c) => c.trim());
      onChange(next);
      refs.current[Math.min(clean.length, 5)]?.focus();
      if (clean.length >= 6) onComplete(clean.slice(0, 6));
      return;
    }
    const next = [...value];
    next[i] = clean;
    onChange(next);
    if (clean && i < 5) refs.current[i + 1]?.focus();
    if (next.every(Boolean)) onComplete(next.join(""));
  };

  return (
    <div className="flex justify-center gap-2" role="group" aria-label={label}>
      {value.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          autoFocus={i === 0}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`${label} ${i + 1}`}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          onChange={(e) => set(i, e.target.value)}
          onKeyDown={(e) => e.key === "Backspace" && !d && i > 0 && refs.current[i - 1]?.focus()}
          className={cn(
            "num h-[52px] w-[44px] rounded-md border border-border-strong bg-surface text-center text-numeric-md text-text focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-border)] focus:outline-none disabled:opacity-60",
            invalid && "border-negative",
          )}
        />
      ))}
    </div>
  );
}

export const emptyCode = () => ["", "", "", "", "", ""];
