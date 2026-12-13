import { http, type HttpHandler } from "msw";
import type { BusinessProfile, EditableProfile, NotificationPrefs, Preferences, Security } from "@/features/settings/model";
import { LOCKED_EVENTS, REPORTING_CURRENCIES, TIME_ZONES } from "@/features/settings/model";
import * as db from "../db/core";
import { settings, settingsStore } from "../db/settings";
import { localise, newId, T, type Lang } from "../db/store";
import { audit } from "../db/team";
import { handle, route } from "./util";

const requireManage = () => {
  if (!db.can("settings.manage")) throw new db.MockError(403, "forbidden");
};

const profile = (lang: Lang): BusinessProfile => {
  const s = settings();
  return { ...localise(s.profile, lang), documents: localise(s.documents, lang) };
};

const security = (lang: Lang): Security => {
  const s = settings();
  return { passkeys: s.passkeys, twoStep: s.twoStep, sessions: localise(s.sessions, lang), walletBackups: s.walletBackups ?? {} };
};

const addressDocNeeded = () => settings().documents.some((d) => d.id === "d_address" && d.status === "needed");

export const settingsHandlers: HttpHandler[] = [
  /* ---------------------------------------------------------------- refinements of core endpoints */
  // Preferences saved in Settings show up wherever the app reads them.
  http.get(route("/me"), handle(({ lang }) => ({ ...db.me(lang), preferences: settings().preferences }), { latency: 80 })),
  // The document request on Home goes away once the document is uploaded.
  http.get(route("/attention"), handle(({ lang }) => ({ items: db.attention(lang).filter((a) => a.type !== "document_needed" || addressDocNeeded()) }))),

  /* ---------------------------------------------------------------- business profile */
  http.get(route("/settings/business"), handle(({ lang }) => profile(lang))),
  http.patch(route("/settings/business"), handle(async ({ request, lang }) => {
    requireManage();
    const body = (await request.json()) as Partial<EditableProfile>;
    const allowed: (keyof EditableProfile)[] = ["tradingName", "address", "website", "email", "phone"];
    for (const key of allowed) if (typeof body[key] === "string") settings().profile[key] = body[key]!.trim();
    settingsStore.save();
    audit("settings", "settings_changed", T("Business profile updated", "企业资料已更新"));
    return profile(lang);
  })),
  http.post(route("/settings/business/documents/:id"), handle(async ({ request, params, lang }) => {
    if (!db.can("settings.view")) throw new db.MockError(403, "forbidden");
    const doc = settings().documents.find((d) => d.id === params.id);
    if (!doc) throw new db.MockError(404, "not_found");
    const { fileName } = (await request.json()) as { fileName: string };
    Object.assign(doc, { status: "in_review", fileName, uploadedAt: new Date().toISOString() });
    settingsStore.save();
    audit("settings", "document_uploaded", doc.name);
    return profile(lang).documents.find((d) => d.id === doc.id);
  }, { latency: 900 })),

  /* ---------------------------------------------------------------- security (every member manages their own) */
  http.get(route("/settings/security"), handle(({ lang }) => security(lang))),
  http.post(route("/settings/security/passkeys"), handle(async ({ request, lang }) => {
    const { name } = (await request.json()) as { name: string };
    settings().passkeys.push({ id: newId("pk_"), name: name.trim() || "Passkey", createdAt: new Date().toISOString() });
    settingsStore.save();
    audit("security", "passkey_added", T(name, name));
    return security(lang);
  }, { latency: 700 })),
  http.delete(route("/settings/security/passkeys/:id"), handle(({ params, lang }) => {
    const keys = settings().passkeys;
    const key = keys.find((k) => k.id === params.id);
    if (!key) throw new db.MockError(404, "not_found");
    // Keep at least one way to sign in.
    if (keys.length === 1 && !settings().twoStep.app) throw new db.MockError(409, "last_method");
    keys.splice(keys.indexOf(key), 1);
    settingsStore.save();
    audit("security", "passkey_removed", T(key.name, key.name));
    return security(lang);
  })),
  http.patch(route("/settings/security/two-step"), handle(async ({ request, lang }) => {
    const body = (await request.json()) as Partial<{ app: boolean; sms: boolean }>;
    const next = { ...settings().twoStep, ...body };
    if (!next.app && !next.sms) throw new db.MockError(409, "last_method");
    settings().twoStep = next;
    settingsStore.save();
    audit("security", "settings_changed", T("Two-step verification changed", "两步验证已更改"));
    return security(lang);
  })),
  http.delete(route("/settings/security/sessions/:id"), handle(({ params, lang }) => {
    const s = settings();
    s.sessions = s.sessions.filter((x) => x.current || (params.id !== "others" && x.id !== params.id));
    settingsStore.save();
    audit("security", "session_ended", T(params.id === "others" ? "All other devices" : "One device", params.id === "others" ? "所有其他设备" : "一台设备"));
    return security(lang);
  })),

  // Embedded wallets are non-custodial: the backup is encrypted on the member's device and Vectant never sees the key.
  http.post(route("/settings/security/wallets/:id/backup"), handle(({ params, lang }) => {
    const wallet = db.bank().wallets.find((w) => w.id === params.id);
    if (!wallet) throw new db.MockError(404, "not_found");
    const s = settings();
    s.walletBackups = { ...(s.walletBackups ?? {}), [wallet.id]: new Date().toISOString() };
    settingsStore.save();
    audit("security", "settings_changed", T(`Backed up the ${wallet.chain} wallet`, `已备份 ${wallet.chain} 钱包`));
    return security(lang);
  }, { latency: 900 })),

  /* ---------------------------------------------------------------- notification preferences */
  http.get(route("/settings/notifications"), handle(() => settings().notifications)),
  http.patch(route("/settings/notifications"), handle(async ({ request }) => {
    const body = (await request.json()) as NotificationPrefs;
    for (const e of LOCKED_EVENTS) body[e] = { app: true, email: true, push: true };
    settings().notifications = body;
    settingsStore.save();
    return body;
  })),

  /* ---------------------------------------------------------------- preferences */
  http.patch(route("/settings/preferences"), handle(async ({ request }) => {
    const body = (await request.json()) as Partial<Preferences>;
    const p = settings().preferences;
    if (body.reportingCurrency && REPORTING_CURRENCIES.includes(body.reportingCurrency)) p.reportingCurrency = body.reportingCurrency;
    if (body.timeZone && TIME_ZONES.includes(body.timeZone)) p.timeZone = body.timeZone;
    settingsStore.save();
    return p;
  })),
];
