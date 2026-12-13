"use client";

import { useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { ChatContext } from "./store";

/** Who wrote a message. "assistant" is automated; "agent" is a named person from support. */
export type ChatSender = "me" | "assistant" | "agent" | "system";

/** Questions offered as chips. "person" asks for a hand-over. */
export type ChatIntent = "where" | "failed" | "limit" | "person";

export interface ChatMessage {
  id: string;
  from: ChatSender;
  text: string;
  at: string;
  /** The agent's name, on agent messages. */
  author?: string;
  /** An in-app place the answer points to. */
  link?: { label: string; href: string };
}

export interface ChatRequest {
  conversationId: string;
  text: string;
  intent?: ChatIntent;
  context?: ChatContext | null;
}

export interface ChatResponse {
  replies: ChatMessage[];
  /** Set once a person has joined. */
  agent?: { name: string };
}

export const useChatSend = () => useMutation({ mutationFn: (body: ChatRequest) => api.post<ChatResponse>("/chat/messages", body) });
