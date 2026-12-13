"use client";

import { create } from "zustand";

/** What the chat was opened about. A card for it is pinned at the top and sent along. */
export interface ChatContext {
  type: "transaction" | "card" | "loan" | "general";
  id?: string;
  title: string;
  detail?: string;
}

export const useChat = create<{ open: boolean; context: ChatContext | null; show: (context?: ChatContext) => void; hide: () => void }>((set) => ({
  open: false,
  context: null,
  show: (context) => set({ open: true, context: context ?? null }),
  hide: () => set({ open: false }),
}));

export const openChat = (context?: ChatContext) => useChat.getState().show(context);
