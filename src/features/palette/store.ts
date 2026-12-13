"use client";

import { create } from "zustand";

/** The command palette opens from ⌘K / Ctrl+K and from the search field in the top bar. */
export const usePalette = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));

export const openPalette = () => usePalette.getState().setOpen(true);
