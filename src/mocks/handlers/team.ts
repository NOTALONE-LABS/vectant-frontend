import { http, type HttpHandler } from "msw";
import type { Member, Permission, Role } from "@/lib/api/types";
import { ROLES, type AuditEntry, type Policy, type RoleInfo } from "@/features/team/model";
import * as db from "../db/core";
import { ago, localise, newId, T, type Lang } from "../db/store";
import { audit, auditActor, team, teamStore } from "../db/team";
import { handle, query, route } from "./util";

const ROLE_DESCRIPTION = {
  owner: T("Everything, including approving payments and closing the business.", "全部权限，包括审批付款和关闭企业账户。"),
  admin: T("Runs the workspace: team, settings, cards and accounts. Can't approve payments.", "管理工作区：团队、设置、卡片和账户。不能审批付款。"),
  finance: T("Sends and approves payments, issues cards and manages accounts.", "发起和审批付款、发卡并管理账户。"),
  trader: T("Places trades and sees balances. Can't move money out.", "下单交易并查看余额。不能转出资金。"),
  cardholder: T("Uses their own card and sees their own spending.", "使用自己的卡片并查看自己的消费。"),
  viewer: T("Sees everything, changes nothing. Good for accountants.", "可查看全部内容，但不能更改。适合会计。"),
} as const;

const requireManage = () => {
  if (!db.can("team.manage")) throw new db.MockError(403, "forbidden");
};

const roleName = (role: Role, lang: Lang) => db.ROLE_LABEL[role][lang];

function roles(lang: Lang): RoleInfo[] {
  const members = db.bank().members.filter((m) => m.status !== "suspended");
  const preset: RoleInfo[] = ROLES.map((role) => ({
    id: role,
    role,
    name: roleName(role, lang),
    description: ROLE_DESCRIPTION[role][lang],
    permissions: db.ROLE_PERMISSIONS[role],
    members: members.filter((m) => m.role === role).length,
  }));
  return [...preset, ...team().customRoles.map((r) => ({ ...r, members: 0 }))];
}

function auditView(lang: Lang): AuditEntry[] {
  return team().audit.map((row) => ({ ...localise(row, lang), actor: auditActor(row.actorId) }));
}

const findMember = (id: string) => {
  const member = db.bank().members.find((m) => m.id === id);
  if (!member) throw new db.MockError(404, "not_found");
  return member;
};

export const teamHandlers: HttpHandler[] = [
  /* ---------------------------------------------------------------- members */
  http.post(route("/members"), handle(async ({ request }) => {
    requireManage();
    const body = (await request.json()) as { name: string; email: string; role: Role; perPayment?: string };
    if (body.role === "owner") throw new db.MockError(403, "forbidden");
    const member: Member = {
      id: newId("m_"), name: body.name.trim(), email: body.email.trim().toLowerCase(), role: body.role, status: "invited",
      limits: body.perPayment ? { perPayment: { amount: body.perPayment, asset: "USD" } } : {}, joinedAt: new Date().toISOString(),
    };
    db.bank().members.push(member);
    db.saveBank();
    audit("team", "member_invited", T(`${member.name} as ${roleName(member.role, "en")}`, `${member.name}，${roleName(member.role, "zh")}`));
    return member;
  })),
  http.patch(route("/members/:id"), handle(async ({ request, params }) => {
    requireManage();
    const member = findMember(params.id);
    const body = (await request.json()) as { role?: Role; perPayment?: string | null; status?: "active" | "suspended" };
    if (member.role === "owner" || member.id === db.currentMember().id) throw new db.MockError(403, "forbidden");
    if (body.role && body.role !== member.role) {
      if (body.role === "owner") throw new db.MockError(403, "forbidden");
      audit("team", "role_changed", T(`${member.name}: ${roleName(member.role, "en")} → ${roleName(body.role, "en")}`, `${member.name}：${roleName(member.role, "zh")} → ${roleName(body.role, "zh")}`));
      member.role = body.role;
    }
    if (body.perPayment !== undefined) {
      member.limits = body.perPayment ? { ...member.limits, perPayment: { amount: body.perPayment, asset: "USD" } } : { ...member.limits, perPayment: undefined };
      audit("team", "limits_changed", T(`${member.name}: ${body.perPayment ? `US$${Number(body.perPayment).toLocaleString("en")} per payment` : "no limit"}`, `${member.name}：${body.perPayment ? `单笔 US$${Number(body.perPayment).toLocaleString("en")}` : "不设限额"}`));
    }
    if (body.status && member.status !== "invited") member.status = body.status;
    db.saveBank();
    return member;
  })),
  http.delete(route("/members/:id"), handle(({ params }) => {
    requireManage();
    const member = findMember(params.id);
    if (member.role === "owner" || member.id === db.currentMember().id) throw new db.MockError(403, "forbidden");
    db.bank().members.splice(db.bank().members.indexOf(member), 1);
    db.saveBank();
    audit("team", "member_removed", T(member.name, member.name));
  })),
  http.post(route("/members/:id/resend"), handle(({ params }) => {
    requireManage();
    const member = findMember(params.id);
    if (member.status !== "invited") throw new db.MockError(409, "not_pending");
    member.joinedAt = ago(0, new Date().getHours(), new Date().getMinutes());
    db.saveBank();
  })),

  /* ---------------------------------------------------------------- roles */
  http.get(route("/roles"), handle(({ lang }) => ({ items: roles(lang) }))),
  http.post(route("/roles"), handle(async ({ request }) => {
    requireManage();
    const body = (await request.json()) as { name: string; description?: string; permissions: Permission[] };
    const role = { id: newId("role_"), name: body.name.trim(), description: body.description?.trim() ?? "", permissions: body.permissions };
    team().customRoles.push(role);
    teamStore.save();
    audit("team", "policy_changed", T(`Custom role “${role.name}” created`, `已创建自定义角色“${role.name}”`));
    return role;
  })),
  http.delete(route("/roles/:id"), handle(({ params }) => {
    requireManage();
    const roles = team().customRoles;
    const i = roles.findIndex((r) => r.id === params.id);
    if (i < 0) throw new db.MockError(404, "not_found");
    roles.splice(i, 1);
    teamStore.save();
  })),

  /* ---------------------------------------------------------------- approval policies */
  http.get(route("/policies"), handle(() => ({ items: team().policies }))),
  http.patch(route("/policies/:id"), handle(async ({ request, params }) => {
    requireManage();
    const body = (await request.json()) as Omit<Policy, "id">;
    const policies = team().policies;
    const existing = policies.find((p) => p.id === params.id);
    const next: Policy = { ...body, id: existing?.id ?? newId("p_"), approvals: Math.min(3, Math.max(1, body.approvals)) };
    if (existing) policies.splice(policies.indexOf(existing), 1, next);
    else policies.push(next);
    teamStore.save();
    audit("team", "policy_changed", T("Approval rule updated", "审批规则已更新"));
    return next;
  })),
  http.delete(route("/policies/:id"), handle(({ params }) => {
    requireManage();
    const policies = team().policies;
    const i = policies.findIndex((p) => p.id === params.id);
    if (i < 0) throw new db.MockError(404, "not_found");
    policies.splice(i, 1);
    teamStore.save();
    audit("team", "policy_changed", T("Approval rule removed", "审批规则已删除"));
  })),

  /* ---------------------------------------------------------------- audit log */
  http.get(route("/audit"), handle(({ request, lang }) => {
    if (!db.can("team.view")) throw new db.MockError(403, "forbidden");
    const p = query(request);
    const actor = p.get("actor");
    const area = p.get("area");
    const q = p.get("q")?.toLowerCase().trim();
    const items = auditView(lang).filter(
      (e) => (!actor || e.actor.id === actor) && (!area || e.area === area) && (!q || `${e.target} ${e.actor.name} ${e.ip}`.toLowerCase().includes(q)),
    );
    return { items };
  })),
];
