import { http, type HttpHandler } from "msw";
import * as db from "../db/core";
import { newId, T, localise } from "../db/store";
import { handle, route } from "./util";

/**
 * Sign-in in three short steps, the way the real identity provider will answer:
 * start (Google, passkey or email) → email code when needed → second factor → signed in.
 * A passkey is already two factors, so it signs in straight away.
 */
type Next = "code" | "second_factor" | "done";

const DEFAULT_EMAIL = "meiling@harbourline.com";

const INVITES: Record<string, { memberId: string; invitedById: string }> = {
  "hl-kenji": { memberId: "m_kenji", invitedById: "m_daniel" },
};

export const authHandlers: HttpHandler[] = [
  http.post(route("/auth/start"), handle(async ({ request }) => {
    const body = (await request.json()) as { method: "google" | "passkey" | "email"; email?: string };
    if (body.method === "passkey") {
      db.updateSession({ signedIn: true });
      return { next: "done" satisfies Next };
    }
    if (body.method === "email") {
      const email = body.email?.trim() ?? "";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new db.MockError(422, "invalid_email");
      return { next: "code" satisfies Next, ticket: newId("tk"), email };
    }
    return { next: "second_factor" satisfies Next, ticket: newId("tk"), email: DEFAULT_EMAIL };
  }, { auth: false, latency: 500 })),

  http.post(route("/auth/code"), handle(async ({ request }) => {
    const { code } = (await request.json()) as { ticket: string; code: string };
    // In the preview any six digits work except 000000, which shows the error.
    if (!/^\d{6}$/.test(code) || code === "000000") throw new db.MockError(422, "invalid_code");
    return { next: "second_factor" satisfies Next };
  }, { auth: false, latency: 500 })),

  http.post(route("/auth/resend"), handle(() => ({ ok: true }), { auth: false, latency: 400 })),

  http.post(route("/auth/second-factor"), handle(async ({ request }) => {
    const { method, code } = (await request.json()) as { ticket: string; method: "passkey" | "code"; code?: string };
    if (method === "code" && (!/^\d{6}$/.test(code ?? "") || code === "000000")) throw new db.MockError(422, "invalid_code");
    db.updateSession({ signedIn: true });
    return { next: "done" satisfies Next };
  }, { auth: false, latency: 600 })),

  /* ---------------------------------------------------------------- team invites */
  http.get(route("/invites/:token"), handle(({ params, lang }) => {
    const invite = INVITES[params.token];
    if (!invite) throw new db.MockError(404, "invite_expired");
    const member = db.bank().members.find((m) => m.id === invite.memberId);
    const by = db.bank().members.find((m) => m.id === invite.invitedById);
    if (!member || !by) throw new db.MockError(404, "invite_expired");
    return {
      token: params.token,
      business: db.BUSINESSES[0].name,
      email: member.email,
      name: member.name,
      role: member.role,
      roleLabel: db.ROLE_LABEL[member.role][lang],
      invitedBy: by.name,
      accepted: member.status === "active",
      access: localise(ROLE_ACCESS[member.role] ?? ROLE_ACCESS.viewer, lang),
    };
  }, { auth: false, latency: 300 })),

  http.post(route("/invites/:token/accept"), handle(({ params }) => {
    const invite = INVITES[params.token];
    const member = invite && db.bank().members.find((m) => m.id === invite.memberId);
    if (!member) throw new db.MockError(404, "invite_expired");
    member.status = "active";
    member.lastActiveAt = new Date().toISOString();
    db.saveBank();
    db.updateSession({ signedIn: true, userId: member.id });
    return { ok: true };
  }, { auth: false, latency: 600 })),
];

/** A plain-language summary of what each role can do, for the invite page. */
const ROLE_ACCESS: Record<string, ReturnType<typeof T>[]> = {
  owner: [T("Everything, including team and settings", "全部权限，包括团队和设置")],
  admin: [
    T("Manage the team and business settings", "管理团队和企业设置"),
    T("See every account, card and payment", "查看所有账户、卡片和付款"),
    T("Issue and manage cards", "发卡和管理卡片"),
  ],
  finance: [
    T("Send and approve payments", "发起和审批付款"),
    T("Manage accounts and recipients", "管理账户和收款人"),
    T("See every account and card", "查看所有账户和卡片"),
  ],
  cardholder: [T("Use your own card", "使用自己的卡片"), T("See your card spending", "查看自己的卡片消费")],
  trader: [T("Place trades", "下单交易"), T("See balances", "查看余额")],
  viewer: [T("See balances and activity", "查看余额和动态"), T("Download statements", "下载对账单")],
};
