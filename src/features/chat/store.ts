"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ChatMessage } from "./api";

/** What the chat was opened about. A card for it is pinned at the top and sent along. */
export interface ChatContext {
  type: "transaction" | "card" | "loan" | "general";
  id?: string;
  title: string;
  detail?: string;
}

interface ChatState {
  open: boolean;
  context: ChatContext | null;
  conversationId: string;
  messages: ChatMessage[];
  /** The person from support, once one has joined. */
  agent: { name: string } | null;
  show: (context?: ChatContext) => void;
  hide: () => void;
  add: (messages: ChatMessage[]) => void;
  setAgent: (agent: { name: string }) => void;
}

const newConversation = (context: ChatContext | null) => ({
  context,
  conversationId: `c_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
  messages: [] as ChatMessage[],
  agent: null,
});

const sameItem = (a: ChatContext | null, b: ChatContext) => !!a && a.type === b.type && a.id === b.id;

/**
 * The conversation lives for the browser tab, so it survives moving between pages and
 * reloads. Opening chat about a different item starts a new conversation about it;
 * opening it without an item carries on the current one.
 */
export const useChat = create<ChatState>()(
  persist(
    (set) => ({
      open: false,
      ...newConversation(null),
      show: (context) =>
        set((s) => (context && !sameItem(s.context, context) ? { open: true, ...newConversation(context) } : { open: true })),
      hide: () => set({ open: false }),
      add: (messages) => set((s) => ({ messages: [...s.messages, ...messages] })),
      setAgent: (agent) => set({ agent }),
    }),
    {
      name: "vt-chat",
      storage: createJSONStorage(() => sessionStorage),
      // Rehydrated by the chat panel after mount, so server and first client render match.
      skipHydration: true,
      partialize: ({ open, context, conversationId, messages, agent }) => ({ open, context, conversationId, messages, agent }),
    },
  ),
);

export const openChat = (context?: ChatContext) => useChat.getState().show(context);
