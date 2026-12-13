"use client";

import { create } from "zustand";

/** Every way into Move money. Other areas open these; they never import the flow components. */
export type MoveFlow =
  | { kind: "send"; recipientId?: string; fromHoldingId?: string; amount?: string }
  | { kind: "transfer"; fromHoldingId?: string; toHoldingId?: string }
  | { kind: "convert"; fromHoldingId?: string; toHoldingId?: string }
  | { kind: "receive"; holdingId?: string }
  | { kind: "scan" }
  | { kind: "addRecipient"; thenSend?: boolean };

export const useMoveFlow = create<{ flow: MoveFlow | null; open: (flow: MoveFlow) => void; close: () => void }>((set) => ({
  flow: null,
  open: (flow) => set({ flow }),
  close: () => set({ flow: null }),
}));

export const openMoveFlow = (flow: MoveFlow) => useMoveFlow.getState().open(flow);
