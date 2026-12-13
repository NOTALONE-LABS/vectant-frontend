import { Check, CircleAlert, Info, TriangleAlert, X, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "info" | "warning" | "negative" | "positive";

const tones: Record<Tone, { box: string; icon: LucideIcon }> = {
  info: { box: "border-info-border bg-info-subtle [&_svg]:text-info", icon: Info },
  warning: { box: "border-warning-border bg-warning-subtle [&_svg]:text-warning", icon: TriangleAlert },
  negative: { box: "border-negative-border bg-negative-subtle [&_svg]:text-negative", icon: CircleAlert },
  positive: { box: "border-positive-border bg-positive-subtle [&_svg]:text-positive", icon: Check },
};

/** Inline alert: icon, a bold first sentence, then detail. */
export function Alert({ tone = "info", title, children, action }: { tone?: Tone; title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  const { box, icon: Icon } = tones[tone];
  return (
    <div role={tone === "negative" ? "alert" : "note"} className={cn("flex gap-3 rounded-lg border p-3 text-body-small", box)}>
      <Icon className="mt-px size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      <div className="grid min-w-0 gap-0.5">
        <p className="strong text-text">{title}</p>
        {children && <div className="text-text">{children}</div>}
        {action && <div className="mt-1">{action}</div>}
      </div>
    </div>
  );
}

/** A row of thin segments filled up to the current step. */
export function Stepper({ step, total, label }: { step: number; total: number; label: string }) {
  return (
    <div className="flex gap-2" role="img" aria-label={label}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={cn("h-[3px] flex-1 rounded-full transition-colors duration-base", i < step ? "bg-accent" : "bg-border")} />
      ))}
    </div>
  );
}

/** A 6 px bar. Meaning is carried by the text beside it, not the colour. */
export function Meter({ value, tone = "accent", label, className }: { value: number; tone?: "accent" | "warning" | "negative" | "positive"; label: string; className?: string }) {
  const fill = { accent: "bg-accent", warning: "bg-warning-solid", negative: "bg-negative-solid", positive: "bg-positive-solid" }[tone];
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div role="meter" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label} className={cn("h-1.5 overflow-hidden rounded-full bg-surface-sunken", className)}>
      <i className={cn("block h-full rounded-full transition-[width] duration-slow", fill)} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Label and value pairs, values end-aligned with tabular figures. */
export function KeyValues({ items, className }: { items: { label: ReactNode; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("grid gap-3 text-body-small", className)}>
      {items.map((item, i) => (
        <div key={i} className="flex justify-between gap-4">
          <dt className="shrink-0 text-text-muted">{item.label}</dt>
          <dd className="strong num min-w-0 text-end [overflow-wrap:anywhere]">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export type TimelineState = "done" | "now" | "todo" | "fail";

/** Vertical progress: done steps filled, the current one ringed, a failure in red. */
export function Timeline({ steps }: { steps: { state: TimelineState; title: ReactNode; detail?: ReactNode }[] }) {
  return (
    <ol className="grid text-start">
      {steps.map((s, i) => (
        <li key={i} className={cn("relative grid grid-cols-[20px_1fr] gap-3 pb-4 last:pb-0", s.state === "todo" && "text-text-muted")}>
          {i < steps.length - 1 && (
            <span aria-hidden="true" className={cn("absolute start-[9px] top-5 bottom-0 w-0.5", s.state === "done" ? "bg-accent" : "bg-border")} />
          )}
          <span
            aria-hidden="true"
            className={cn(
              "z-[1] grid size-5 place-items-center rounded-full border-2 [&_svg]:size-3",
              s.state === "done" && "border-accent bg-accent text-accent-foreground",
              s.state === "now" && "border-accent bg-surface-raised shadow-[0_0_0_4px_var(--color-accent-border)]",
              s.state === "todo" && "border-border-strong bg-surface-raised",
              s.state === "fail" && "border-negative-solid bg-negative-solid text-negative-foreground",
            )}
          >
            {s.state === "done" && <Check strokeWidth={2.5} />}
            {s.state === "fail" && <X strokeWidth={2.5} />}
          </span>
          <div className="min-w-0">
            <p className={cn(s.state !== "todo" && "strong")}>{s.title}</p>
            {s.detail && <p className="text-body-small text-text-muted">{s.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
