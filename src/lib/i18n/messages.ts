import type { Locale } from "./config";
import type en from "../../../messages/en.json";

export type Messages = typeof en;

const loaders: Record<Locale, () => Promise<Messages>> = {
  en: () => import("../../../messages/en.json").then((m) => m.default),
  zh: () => import("../../../messages/zh.json").then((m) => m.default as Messages),
};

export const loadMessages = (locale: Locale) => loaders[locale]();
