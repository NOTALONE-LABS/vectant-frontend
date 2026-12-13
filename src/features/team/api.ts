"use client";

import { api } from "@/lib/api/client";
import { useApiMutation, useApiQuery } from "@/lib/api/queries";
import type { Member, Permission, Role } from "@/lib/api/types";
import type { AuditEntry, AuditQuery, Policy, RoleInfo } from "./model";

const qs = (params: object) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v).map(([k, v]) => [k, String(v)])).toString();
  return s ? `?${s}` : "";
};

export interface Invite {
  name: string;
  email: string;
  role: Role;
  perPayment?: string;
}

export const useInvite = () => useApiMutation((body: Invite) => api.post<Member>("/members", body));
export const useUpdateMember = () =>
  useApiMutation(({ id, ...body }: { id: string; role?: Role; perPayment?: string | null; status?: "active" | "suspended" }) => api.patch<Member>(`/members/${id}`, body));
export const useRemoveMember = () => useApiMutation((id: string) => api.delete(`/members/${id}`));
export const useResendInvite = () => useApiMutation((id: string) => api.post(`/members/${id}/resend`));

export const useRoles = () => useApiQuery<{ items: RoleInfo[] }>(["roles"], "/roles");
export const useCreateRole = () => useApiMutation((body: { name: string; description?: string; permissions: Permission[] }) => api.post<RoleInfo>("/roles", body));
export const useDeleteRole = () => useApiMutation((id: string) => api.delete(`/roles/${id}`));

export const usePolicies = () => useApiQuery<{ items: Policy[] }>(["policies"], "/policies");
export const useSavePolicy = () => useApiMutation(({ id, ...body }: Omit<Policy, "id"> & { id?: string }) => api.patch<Policy>(`/policies/${id ?? "new"}`, body));
export const useDeletePolicy = () => useApiMutation((id: string) => api.delete(`/policies/${id}`));

export const useAudit = (filters: AuditQuery) => useApiQuery<{ items: AuditEntry[] }>(["audit", filters], `/audit${qs(filters)}`);
