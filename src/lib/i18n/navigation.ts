"use client";

import { useLocale } from "use-intl";
import { usePathname } from "next/navigation";
import type { Locale } from "./config";

/** Prefixes an app path ("/home") with the active locale ("/en/home"). */
export function useLocalePath() {
  const locale = useLocale();
  return (path: string) => `/${locale}${path.startsWith("/") ? path : `/${path}`}`;
}

/** The current path without its locale prefix, e.g. "/home". */
export function useAppPathname() {
  const pathname = usePathname();
  const locale = useLocale();
  const rest = pathname.slice(`/${locale}`.length);
  return rest === "" ? "/" : rest;
}

export function swapLocale(pathname: string, from: string, to: Locale) {
  return `/${to}${pathname.slice(`/${from}`.length)}`;
}
