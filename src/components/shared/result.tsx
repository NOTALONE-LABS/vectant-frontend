import { Clock, X } from "lucide-react";
import type { ReactNode } from "react";
import { SYMBOL_BARS } from "@/components/brand/logo-paths";
import { cn } from "@/lib/utils";

/** Success: the three bars of the symbol rise in sequence. No confetti. */
export function ResultMark({ tone }: { tone: "success" | "pending" | "failed" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-16 place-items-center rounded-full",
        tone === "success" && "bg-accent-subtle text-accent",
        tone === "pending" && "bg-warning-subtle text-warning",
        tone === "failed" && "bg-negative-subtle text-negative",
      )}
    >
      {tone === "success" ? (
        <svg viewBox="0 0 32 32" className="size-8">
          {SYMBOL_BARS.map((d, i) => (
            <path key={d} d={d} fill="currentColor" className="animate-bar" style={{ animationDelay: `${i * 80}ms` }} />
          ))}
        </svg>
      ) : tone === "pending" ? (
        <Clock className="size-8" strokeWidth={1.5} />
      ) : (
        <X className="size-8" strokeWidth={1.5} />
      )}
    </span>
  );
}

/** The top of a result screen: mark, title, one or two lines. */
export function ResultHeader({ tone, title, children }: { tone: "success" | "pending" | "failed"; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-3 pt-4 text-center" role="status">
      <ResultMark tone={tone} />
      <h3 className="text-h2">{title}</h3>
      {children && <div className="max-w-[40ch] text-text-muted">{children}</div>}
    </div>
  );
}
