"use client";

import { CircleAlert, ChevronDown } from "lucide-react";
import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const inputClass =
  "w-full rounded-md border border-border-strong bg-surface px-3 text-text placeholder:text-text-muted transition-[border-color,box-shadow] duration-fast focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-border)] focus:outline-none disabled:bg-surface-sunken disabled:text-text-disabled aria-[invalid=true]:border-negative";

interface FieldShellProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  optional?: string;
  id: string;
  children: ReactNode;
  className?: string;
}

/** Label above, hint below; an error replaces the hint and says how to fix it. */
export function FieldShell({ label, hint, error, optional, id, children, className }: FieldShellProps) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={id} className="strong text-body-small">
        {label}
        {optional && <span className="ms-1 font-normal text-text-muted">· {optional}</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} className="flex items-start gap-1.5 text-body-small text-negative">
          <CircleAlert className="mt-0.5 size-[14px] shrink-0" strokeWidth={1.5} aria-hidden="true" />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-msg`} className="text-body-small text-text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  optional?: string;
  /** Structured values such as IBANs and addresses. */
  mono?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
};

export function TextField({ label, hint, error, optional, mono, leading, trailing, className, ...props }: TextFieldProps) {
  const id = useId();
  return (
    <FieldShell label={label} hint={hint} error={error} optional={optional} id={id} className={className}>
      <div className="relative flex items-center">
        {leading && <span className="pointer-events-none absolute start-3 text-text-muted [&_svg]:size-4">{leading}</span>}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-msg` : undefined}
          className={cn(inputClass, "h-[44px]", mono && "font-mono text-mono tracking-wide", leading && "ps-[36px]!", trailing && "pe-[44px]!")}
          {...props}
        />
        {trailing && <span className="absolute end-1">{trailing}</span>}
      </div>
    </FieldShell>
  );
}

type SelectFieldProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> & {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  optional?: string;
  options: { value: string; label: string }[];
};

/** A native select: accessible, and the phone's own picker on mobile. */
export function SelectField({ label, hint, error, optional, options, className, ...props }: SelectFieldProps) {
  const id = useId();
  return (
    <FieldShell label={label} hint={hint} error={error} optional={optional} id={id} className={className}>
      <div className="relative">
        <select id={id} aria-invalid={error ? true : undefined} className={cn(inputClass, "h-[44px] appearance-none pe-10")} {...props}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
      </div>
    </FieldShell>
  );
}

type TextareaFieldProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & { label: ReactNode; hint?: ReactNode; error?: ReactNode; optional?: string };

export function TextareaField({ label, hint, error, optional, className, ...props }: TextareaFieldProps) {
  const id = useId();
  return (
    <FieldShell label={label} hint={hint} error={error} optional={optional} id={id} className={className}>
      <textarea id={id} aria-invalid={error ? true : undefined} className={cn(inputClass, "min-h-24 py-[10px]")} {...props} />
    </FieldShell>
  );
}

/** A compact select for toolbars and filters. */
export function FilterSelect({ label, options, className, ...props }: Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> & { label: string; options: { value: string; label: string }[] }) {
  return (
    <div className={cn("relative", className)}>
      <select aria-label={label} className={cn(inputClass, "h-[36px] appearance-none border-border pe-8 text-body-small")} {...props}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute end-[10px] top-1/2 size-4 -translate-y-1/2 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
    </div>
  );
}
