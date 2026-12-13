/** Team area mock state: custom roles, approval policies and the audit log. Members live in the core bank. */
import type { Permission } from "@/lib/api/types";
import type { AuditAction, AuditArea, Policy } from "@/features/team/model";
import { currentMember, memberName } from "./core";
import { ago, createStore, newId, T, type Text } from "./store";

export interface CustomRole {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
}

interface AuditRow {
  id: string;
  at: string;
  actorId: string;
  area: AuditArea;
  action: AuditAction;
  target: Text;
  ip: string;
  device: Text;
}

interface TeamState {
  customRoles: CustomRole[];
  policies: Policy[];
  audit: AuditRow[];
}

const usd = (amount: string) => ({ amount, asset: "USD" });
const mac = T("Chrome on macOS · Hong Kong", "macOS 上的 Chrome · 中国香港");
const iphone = T("Safari on iPhone · Hong Kong", "iPhone 上的 Safari · 中国香港");
const win = T("Edge on Windows · Singapore", "Windows 上的 Edge · 新加坡");

function seed(): TeamState {
  const row = (days: number, h: number, mi: number, actorId: string, area: AuditArea, action: AuditAction, target: Text, device = mac, ip = "203.145.18.22"): AuditRow => ({
    id: newId("au"), at: ago(days, h, mi), actorId, area, action, target, device, ip,
  });
  return {
    customRoles: [],
    policies: [
      { id: "p_pay", kind: "payment_over", threshold: usd("10000"), approvals: 2, approverRoles: ["owner", "finance"], enabled: true },
      { id: "p_crypto", kind: "crypto_withdrawal", threshold: usd("0"), approvals: 1, approverRoles: ["owner"], enabled: true },
      { id: "p_new", kind: "new_recipient", approvals: 1, approverRoles: ["owner", "admin"], enabled: false },
    ],
    audit: [
      row(0, 9, 30, "m_meiling", "security", "signed_in", T("Passkey", "通行密钥")),
      row(0, 8, 40, "m_daniel", "payments", "payment_approved", T("HK$97,344.00 to Shenzhen Brightway Components Co., Ltd.", "向 Shenzhen Brightway Components Co., Ltd. 支付 HK$97,344.00"), iphone, "116.48.201.7"),
      row(0, 8, 2, "m_priya", "payments", "payment_created", T("HK$97,344.00 to Shenzhen Brightway Components Co., Ltd.", "向 Shenzhen Brightway Components Co., Ltd. 支付 HK$97,344.00"), win, "118.189.40.12"),
      row(0, 7, 31, "m_priya", "payments", "payment_created", T("US$18,500.00 to Lumen Freight Forwarding Ltd", "向 Lumen Freight Forwarding Ltd 支付 US$18,500.00"), win, "118.189.40.12"),
      row(1, 9, 12, "m_daniel", "team", "member_invited", T("Kenji Sato as Admin", "Kenji Sato，管理员"), iphone, "116.48.201.7"),
      row(2, 11, 30, "m_meiling", "payments", "payment_created", T("€4,200.00 to Nordwind GmbH", "向 Nordwind GmbH 支付 €4,200.00")),
      row(3, 16, 2, "m_daniel", "team", "policy_changed", T("Payments above US$10,000 need 2 approvals", "超过 10,000 美元的付款需 2 人审批"), iphone, "116.48.201.7"),
      row(7, 18, 50, "m_daniel", "cards", "card_frozen", T("Card ending 0937", "尾号 0937 的卡片"), iphone, "116.48.201.7"),
      row(9, 10, 5, "m_meiling", "team", "limits_changed", T("Priya Raman: US$100,000.00 per payment", "Priya Raman：单笔 US$100,000.00")),
      row(12, 14, 40, "m_daniel", "cards", "card_issued", T("Virtual card for Amara Okafor", "为 Amara Okafor 发行虚拟卡"), iphone, "116.48.201.7"),
      row(14, 9, 0, "m_grace", "accounts", "export", T("November statements", "11 月对账单"), T("Firefox on Windows · Hong Kong", "Windows 上的 Firefox · 中国香港"), "59.148.92.3"),
      row(20, 15, 22, "m_daniel", "settings", "settings_changed", T("Reporting currency set to USD", "报告币种设为 USD"), iphone, "116.48.201.7"),
      row(30, 11, 0, "m_daniel", "team", "role_changed", T("Tomás Herrera: Viewer → Trader", "Tomás Herrera：查看者 → 交易员"), iphone, "116.48.201.7"),
      row(45, 10, 18, "m_meiling", "security", "passkey_added", T("MacBook Pro", "MacBook Pro")),
    ],
  };
}

export const teamStore = createStore("team", seed);
export const team = () => teamStore.get();

/** Adds a line to the audit log as the signed-in member. */
export function audit(area: AuditArea, action: AuditAction, target: Text) {
  team().audit.unshift({ id: newId("au"), at: new Date().toISOString(), actorId: currentMember().id, area, action, target, ip: "203.145.18.22", device: mac });
  teamStore.save();
}

export const auditActor = (id: string) => ({ id, name: memberName(id) });
export type { AuditRow };
