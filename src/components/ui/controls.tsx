"use client";

import * as RadixCheckbox from "@radix-ui/react-checkbox";
import * as RadixSlider from "@radix-ui/react-slider";
import * as RadixSwitch from "@radix-ui/react-switch";
import { Check } from "lucide-react";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** 40 × 24 switch. The label sits beside it and is part of the hit area. */
export function Switch({ checked, onCheckedChange, label, hint, disabled }: { checked: boolean; onCheckedChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex min-h-[44px] items-center gap-4">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <span className="strong block">{label}</span>
        {hint && <span className="block text-body-small text-text-muted">{hint}</span>}
      </label>
      <RadixSwitch.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className="relative h-6 w-10 shrink-0 rounded-full bg-border-strong transition-colors duration-base data-[state=checked]:bg-accent disabled:opacity-60"
      >
        <RadixSwitch.Thumb className="block size-5 translate-x-0.5 rounded-full bg-[#fff] shadow-sm transition-transform duration-base data-[state=checked]:translate-x-[18px] rtl:data-[state=checked]:-translate-x-[18px]" />
      </RadixSwitch.Root>
    </div>
  );
}

export function Checkbox({ checked, onCheckedChange, label, hint }: { checked: boolean; onCheckedChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode }) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <RadixCheckbox.Root
        id={id}
        checked={checked}
        onCheckedChange={(v) => onCheckedChange(v === true)}
        className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-xs border-[1.5px] border-border-strong bg-surface data-[state=checked]:border-accent data-[state=checked]:bg-accent"
      >
        <RadixCheckbox.Indicator>
          <Check className="size-[14px] text-accent-foreground" strokeWidth={2.5} />
        </RadixCheckbox.Indicator>
      </RadixCheckbox.Root>
      <label htmlFor={id} className="cursor-pointer">
        <span className="block">{label}</span>
        {hint && <span className="block text-body-small text-text-muted">{hint}</span>}
      </label>
    </div>
  );
}

export function Slider({ value, onValueChange, min, max, step, label, className }: { value: number; onValueChange: (v: number) => void; min: number; max: number; step: number; label: string; className?: string }) {
  return (
    <RadixSlider.Root
      value={[value]}
      onValueChange={([v]) => onValueChange(v)}
      min={min}
      max={max}
      step={step}
      className={cn("relative flex h-6 touch-none select-none items-center", className)}
    >
      <RadixSlider.Track className="relative h-1.5 grow rounded-full bg-surface-sunken">
        <RadixSlider.Range className="absolute h-full rounded-full bg-accent" />
      </RadixSlider.Track>
      <RadixSlider.Thumb aria-label={label} className="block size-5 rounded-full border-2 border-accent bg-surface shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring" />
    </RadixSlider.Root>
  );
}

/** Small pill group for switching a view or period. */
export function Segmented<V extends string>({ value, onChange, options, label }: { value: V; onChange: (v: V) => void; options: { value: V; label: string }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-md border border-border bg-surface p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className="h-[28px] whitespace-nowrap rounded-[5px] px-[10px] text-body-small font-medium text-text-muted aria-pressed:bg-surface-sunken aria-pressed:text-text"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
