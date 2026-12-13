"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocale } from "use-intl";
import { api } from "@/lib/api/client";
import type { Role } from "@/lib/api/types";

import { authProvider } from "./provider";

export type { AuthStep } from "./provider";

export interface Invite {
  token: string;
  business: string;
  email: string;
  name: string;
  role: Role;
  roleLabel: string;
  invitedBy: string;
  accepted: boolean;
  access: string[];
}

export const useAuthStart = () => useMutation({ mutationFn: authProvider.start });
export const useAuthCode = () => useMutation({ mutationFn: authProvider.verifyEmailCode });
export const useResendCode = () => useMutation({ mutationFn: authProvider.resendEmailCode });
export const useSecondFactor = () => useMutation({ mutationFn: authProvider.secondFactor });

export function useInvite(token: string) {
  const locale = useLocale();
  return useQuery({ queryKey: ["invite", token, locale], queryFn: () => api.get<Invite>(`/invites/${token}`), retry: false });
}
export const useAcceptInvite = () => useMutation({ mutationFn: (token: string) => api.post(`/invites/${token}/accept`) });

/** Only paths inside the app are followed after sign-in, so a crafted link can't send people elsewhere. */
export function safeNext(next: string | null, locale: string) {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return `/${locale}/home`;
  return next.startsWith(`/${locale}/`) || /^\/(en|zh)\//.test(next) ? next : `/${locale}${next}`;
}
