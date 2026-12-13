"use client";

import { api } from "@/lib/api/client";
import { useApiMutation, useApiQuery } from "@/lib/api/queries";
import type { BusinessDocument, BusinessProfile, EditableProfile, NotificationPrefs, Preferences, Security } from "./model";

export const useBusinessProfile = () => useApiQuery<BusinessProfile>(["settings", "business"], "/settings/business");
export const useUpdateProfile = () => useApiMutation((body: Partial<EditableProfile>) => api.patch<BusinessProfile>("/settings/business", body));
export const useUploadDocument = () => useApiMutation(({ id, fileName }: { id: string; fileName: string }) => api.post<BusinessDocument>(`/settings/business/documents/${id}`, { fileName }));

export const useSecurity = () => useApiQuery<Security>(["settings", "security"], "/settings/security");
export const useAddPasskey = () => useApiMutation((name: string) => api.post<Security>("/settings/security/passkeys", { name }));
export const useRemovePasskey = () => useApiMutation((id: string) => api.delete<Security>(`/settings/security/passkeys/${id}`));
export const useSetTwoStep = () => useApiMutation((body: Partial<{ app: boolean; sms: boolean }>) => api.patch<Security>("/settings/security/two-step", body));
/** Pass "others" to sign out every device but this one. */
export const useEndSession = () => useApiMutation((id: string) => api.delete<Security>(`/settings/security/sessions/${id}`));

export const useBackupWallet = () => useApiMutation((id: string) => api.post<Security>(`/settings/security/wallets/${id}/backup`));

export const useNotificationPrefs = () => useApiQuery<NotificationPrefs>(["settings", "notifications"], "/settings/notifications");
export const useSaveNotificationPrefs = () => useApiMutation((body: NotificationPrefs) => api.patch<NotificationPrefs>("/settings/notifications", body));

export const useSavePreferences = () => useApiMutation((body: Partial<Preferences>) => api.patch<Preferences>("/settings/preferences", body));
