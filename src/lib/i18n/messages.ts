import type { Locale } from "./config";
import { NAMESPACES, type Messages } from "./namespaces";

export type { Messages };

/** One JSON file per area and language: messages/{locale}/{namespace}.json */
export async function loadMessages(locale: Locale): Promise<Messages> {
  const entries = await Promise.all(
    NAMESPACES.map(async (ns) => [ns, (await import(`../../../messages/${locale}/${ns}.json`)).default] as const),
  );
  return Object.fromEntries(entries) as unknown as Messages;
}
