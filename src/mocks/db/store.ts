/**
 * Tiny persistence for the mock backend. State lives in memory and is mirrored to
 * sessionStorage, so a reload keeps what you did in this tab and a new tab starts fresh.
 * Mock handlers run in the page (MSW forwards requests from its service worker).
 */
export type Text = { en: string; zh: string };
export type Lang = "en" | "zh";

/** A string in both languages. */
export const T = (en: string, zh: string): Text => ({ en, zh });

const isText = (v: unknown): v is Text =>
  !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 2 && "en" in v && "zh" in v;

/** Replaces every {en, zh} pair in a value with the string for `lang`. */
export function localise<T>(value: T, lang: Lang): Localised<T> {
  if (isText(value)) return value[lang] as Localised<T>;
  if (Array.isArray(value)) return value.map((v) => localise(v, lang)) as Localised<T>;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localise(v, lang)])) as Localised<T>;
  }
  return value as Localised<T>;
}

export type Localised<T> = T extends Text
  ? string
  : T extends (infer U)[]
    ? Localised<U>[]
    : T extends object
      ? { [K in keyof T]: Localised<T[K]> }
      : T;

const registry: { key: string; reset: () => void }[] = [];

/** Creates a persisted slice of mock state. `seed` builds the initial value. */
export function createStore<S>(key: string, seed: () => S) {
  const storageKey = `vt-mock:${key}`;
  let state: S | undefined;
  const load = (): S => {
    if (state) return state;
    try {
      const saved = typeof sessionStorage !== "undefined" ? sessionStorage.getItem(storageKey) : null;
      state = saved ? (JSON.parse(saved) as S) : seed();
    } catch {
      state = seed();
    }
    return state;
  };
  const store = {
    get: load,
    save() {
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(load()));
      } catch {
        /* storage unavailable: keep in memory */
      }
    },
    reset() {
      state = seed();
      try {
        sessionStorage.removeItem(storageKey);
      } catch {
        /* ignore */
      }
    },
  };
  registry.push({ key, reset: store.reset });
  return store;
}

export const resetAllStores = () => registry.forEach((s) => s.reset());

let counter = Date.now() % 100000;
export const newId = (prefix: string) => `${prefix}${(counter++).toString(36)}`;
export const newRef = () => `VT-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
export const newSupportRef = () => `SR-${Math.floor(100000 + Math.random() * 900000)}`;

/** ISO time `days` ago at hh:mm local time. */
export const ago = (days: number, hours = 12, minutes = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
};
export const inDays = (days: number, hours = 9) => ago(-days, hours);
