"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface ShellState {
  collapsed: boolean;
  toggleCollapsed: () => void;
  launcherOpen: boolean;
  setLauncherOpen: (open: boolean) => void;
  moreOpen: boolean;
  setMoreOpen: (open: boolean) => void;
}

export const useShell = create<ShellState>()(
  persist(
    (set) => ({
      collapsed: false,
      toggleCollapsed: () => set((s) => ({ collapsed: !s.collapsed })),
      launcherOpen: false,
      setLauncherOpen: (launcherOpen) => set({ launcherOpen }),
      moreOpen: false,
      setMoreOpen: (moreOpen) => set({ moreOpen }),
    }),
    { name: "vt-shell", partialize: (s) => ({ collapsed: s.collapsed }) },
  ),
);
