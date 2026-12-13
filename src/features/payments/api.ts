"use client";

import { api } from "@/lib/api/client";
import { useApiMutation, useApiQuery } from "@/lib/api/queries";
import type { Approval, Transaction } from "@/lib/api/types";
import type { Money } from "@/lib/money";

/* ------------------------------------------------------------------ batches */

export type BatchStatus = "pending_approval" | "processing" | "completed" | "partial" | "failed" | "rejected";

export interface BatchRow {
  id: string;
  recipientId: string;
  name: string;
  amount: Money;
  reference?: string;
  status: "waiting" | "paid" | "failed" | "cancelled";
  transactionId?: string;
  failureReason?: string;
}

export interface Batch {
  id: string;
  name: string;
  status: BatchStatus;
  createdBy: string;
  createdAt: string;
  count: number;
  totals: Money[];
  rows: BatchRow[];
  approval?: Approval;
}

export interface NewBatch {
  name: string;
  rows: { recipientId: string; amount: Money; reference?: string }[];
}

export const useBatches = () => useApiQuery<{ items: Batch[] }>(["batches"], "/payments/batches");
export const useBatch = (id: string) =>
  useApiQuery<Batch>(["batches", id], `/payments/batches/${id}`, { refetchInterval: 5000 });
export const useCreateBatch = () => useApiMutation((body: NewBatch) => api.post<Batch>("/payments/batches", body));
export const useDecideBatch = () =>
  useApiMutation(({ id, decision }: { id: string; decision: "approve" | "reject" }) => api.post<Batch>(`/payments/batches/${id}/${decision}`));

/* ------------------------------------------------------------------ scheduled */

export type Repeat = "none" | "weekly" | "monthly";

export interface Schedule {
  transaction: Transaction;
  repeat: Repeat;
  paused: boolean;
}

export const useSchedules = () => useApiQuery<{ items: Schedule[] }>(["scheduled"], "/payments/scheduled");
export const useUpdateSchedule = () =>
  useApiMutation(({ id, ...patch }: { id: string; paused?: boolean; repeat?: Repeat }) => api.patch<Schedule>(`/payments/scheduled/${id}`, patch));
