import { Slot } from "@radix-ui/react-slot";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "destructive" | "inverted";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "border-transparent bg-accent text-accent-foreground hover:bg-accent-hover active:bg-accent-active",
  secondary: "border-border bg-surface text-text shadow-xs hover:bg-surface-sunken",
  ghost: "border-transparent bg-transparent text-text hover:bg-surface-sunken",
  destructive: "border-transparent bg-negative-solid text-negative-foreground",
  /** For brand surfaces such as the navigation rail. */
  inverted: "border-transparent bg-brand-foreground text-brand hover:bg-[var(--accent-100)]",
};

const sizes: Record<Size, string> = {
  sm: "h-8 rounded-sm px-3 text-body-small",
  md: "h-10 rounded-md px-4",
  lg: "h-12 rounded-lg px-5",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  asChild?: boolean;
}

export function Button({ variant = "secondary", size = "md", loading, asChild, className, children, disabled, ...props }: ButtonProps) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      className={cn(
        "strong inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap border transition-colors duration-fast ease-standard active:scale-[0.98] [&_svg]:size-4 [&_svg]:shrink-0",
        "disabled:border-transparent disabled:bg-surface-sunken disabled:text-text-disabled disabled:shadow-none disabled:active:scale-100",
        variants[variant],
        sizes[size],
        loading && "pointer-events-none",
        className,
      )}
      disabled={disabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading && <span className="size-[14px] animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />}
          {children}
        </>
      )}
    </Component>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Icon buttons always need an accessible name. */
  "aria-label": string;
  size?: "sm" | "md";
  tone?: "default" | "brand";
}

export function IconButton({ size = "md", tone = "default", className, ...props }: IconButtonProps) {
  return (
    <button
      className={cn(
        "relative grid shrink-0 place-items-center rounded-md transition-colors duration-fast ease-standard [&_svg]:size-5",
        size === "md" ? "size-10" : "size-8",
        tone === "default"
          ? "text-text-muted hover:bg-surface-sunken hover:text-text"
          : "text-brand-muted hover:bg-[rgb(255_255_255/0.1)] hover:text-brand-foreground",
        className,
      )}
      {...props}
    />
  );
}
