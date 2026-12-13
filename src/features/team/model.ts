import type { Money } from "@/lib/money";
import type { Permission, Role } from "@/lib/api/types";

/** Shared by the team pages and the team mock. No React here. */

export const ROLES: Role[] = ["owner", "admin", "finance", "trader", "cardholder", "viewer"];

/** Roles that can send money get an optional per-payment limit. */
export const SENDS_MONEY: Role[] = ["admin", "finance"];

export type Area = "accounts" | "payments" | "cards" | "earn" | "borrow" | "trade" | "team" | "settings";
export type Ability = "view" | "initiate" | "approve" | "manage";

export const AREAS: Area[] = ["accounts", "payments", "cards", "earn", "borrow", "trade", "team", "settings"];
export const ABILITIES: Ability[] = ["view", "initiate", "approve", "manage"];

/** Which permission each cell of the roles matrix stands for. A missing cell does not apply to that area. */
export const MATRIX: Record<Area, Partial<Record<Ability, Permission>>> = {
  accounts: { view: "accounts.view", manage: "accounts.manage" },
  payments: { view: "payments.view", initiate: "payments.initiate", approve: "payments.approve" },
  cards: { view: "cards.view", initiate: "cards.issue", manage: "cards.manage" },
  earn: { view: "earn.view", manage: "earn.manage" },
  borrow: { view: "borrow.view", manage: "borrow.manage" },
  trade: { view: "trade.view", initiate: "trade.place" },
  team: { view: "team.view", manage: "team.manage" },
  settings: { view: "settings.view", manage: "settings.manage" },
};

export interface RoleInfo {
  id: string;
  /** Preset roles map to a Role; custom roles do not. */
  role?: Role;
  name: string;
  description: string;
  permissions: Permission[];
  members: number;
}

export type PolicyKind = "payment_over" | "new_recipient" | "crypto_withdrawal";

export interface Policy {
  id: string;
  kind: PolicyKind;
  /** For payment_over and crypto_withdrawal. */
  threshold?: Money;
  approvals: number;
  approverRoles: Role[];
  enabled: boolean;
}

export type AuditAction =
  | "signed_in" | "payment_created" | "payment_approved" | "payment_rejected" | "member_invited" | "member_removed"
  | "role_changed" | "limits_changed" | "card_frozen" | "card_issued" | "policy_changed" | "settings_changed"
  | "passkey_added" | "passkey_removed" | "session_ended" | "document_uploaded" | "export";

export type AuditArea = Area | "security";

export interface AuditEntry {
  id: string;
  at: string;
  actor: { id: string; name: string };
  area: AuditArea;
  action: AuditAction;
  target: string;
  ip: string;
  device: string;
}

export interface AuditQuery {
  actor?: string;
  area?: string;
  q?: string;
}
