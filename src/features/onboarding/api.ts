"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { useApiQuery } from "@/lib/api/queries";
import type { Application, Checklist, DocumentKind, Person, VerificationStatus } from "./types";

export const useApplication = () => useApiQuery<Application>(["onboarding"], "/onboarding");
export const useVerificationStatus = () => useApiQuery<VerificationStatus>(["onboarding", "status"], "/onboarding/status");
export const useChecklist = () => useApiQuery<Checklist>(["onboarding", "checklist"], "/onboarding/checklist");

/** Writes that return the whole application put it straight into the cache, so autosave never flickers. */
function useApplicationWrite<V>(fn: (v: V) => Promise<Application>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data) => queryClient.setQueriesData({ queryKey: ["onboarding"], exact: false, predicate: (q) => q.queryKey.length === 2 }, data),
  });
}

export const useSaveApplication = () => useApplicationWrite((patch: Partial<Application>) => api.patch<Application>("/onboarding", patch));
export const useUploadDocument = () => useApplicationWrite((file: { kind: DocumentKind; name: string; size: number }) => api.post<Application>("/onboarding/documents", file));
export const useRemoveDocument = () => useApplicationWrite((kind: DocumentKind) => api.delete<Application>(`/onboarding/documents/${kind}`));
export const useAddPerson = () => useApplicationWrite((person: Omit<Person, "id" | "identity">) => api.post<Application>("/onboarding/people", person));
export const useRemovePerson = () => useApplicationWrite((id: string) => api.delete<Application>(`/onboarding/people/${id}`));
export const useCreateWallets = () => useApplicationWrite(() => api.post<Application>("/onboarding/wallets"));
export const useStartIdentity = () => useApplicationWrite((id: string) => api.post<Application>(`/onboarding/people/${id}/identity`));

/** Submitting and answering requests change what the whole app may do, so everything refreshes. */
function useRefreshingMutation<V>(fn: (v: V) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => queryClient.invalidateQueries() });
}
export const useSubmitApplication = () => useRefreshingMutation(() => api.post("/onboarding/submit"));
export const useAnswerRequirement = () => useRefreshingMutation((id: string) => api.post(`/onboarding/requirements/${id}`));
