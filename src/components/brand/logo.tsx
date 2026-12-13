import { SYMBOL_BARS, WORDMARK_PATH, WORDMARK_TRANSFORM } from "./logo-paths";

/** The three-bar symbol. Follows the text colour. */
export function LogoSymbol({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      {SYMBOL_BARS.map((d) => (
        <path key={d} d={d} fill="currentColor" />
      ))}
    </svg>
  );
}

/** Symbol and wordmark together. Follows the text colour. */
export function LogoLockup({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 131.6 32" className={className} role="img" aria-label="Vectant">
      {SYMBOL_BARS.map((d) => (
        <path key={d} d={d} fill="currentColor" />
      ))}
      <path transform={WORDMARK_TRANSFORM} d={WORDMARK_PATH} fill="currentColor" />
    </svg>
  );
}
