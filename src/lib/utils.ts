import { clsx, type ClassValue } from "clsx";

/** Joins class names. Token-named utilities do not collide, so no merge step is needed. */
export const cn = (...inputs: ClassValue[]) => clsx(inputs);

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
