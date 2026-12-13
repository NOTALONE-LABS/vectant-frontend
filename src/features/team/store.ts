"use client";

import { create } from "zustand";

/** The invite flow can be opened from the team pages and from the command palette. */
export const useInviteFlow = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));

export const openInvite = () => useInviteFlow.getState().setOpen(true);
