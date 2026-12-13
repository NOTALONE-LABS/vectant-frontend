"use client";

import * as RadixToast from "@radix-ui/react-toast";
import { create } from "zustand";

interface ToastItem {
  id: number;
  message: string;
}

const useToasts = create<{ items: ToastItem[]; push: (message: string) => void; remove: (id: number) => void }>((set) => ({
  items: [],
  push: (message) => set((s) => ({ items: [...s.items, { id: Date.now() + Math.random(), message }] })),
  remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
}));

/** Shows a one-line confirmation. */
export const toast = (message: string) => useToasts.getState().push(message);

export function Toaster() {
  const { items, remove } = useToasts();
  return (
    <RadixToast.Provider duration={5000}>
      {items.map((item) => (
        <RadixToast.Root
          key={item.id}
          onOpenChange={(open) => !open && remove(item.id)}
          className="inline-flex animate-rise items-center gap-3 rounded-lg bg-text px-4 py-3 text-body-small font-medium text-background shadow-md"
        >
          <RadixToast.Description>{item.message}</RadixToast.Description>
        </RadixToast.Root>
      ))}
      <RadixToast.Viewport className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--layout-tabbar)+var(--space-4))] z-toast flex flex-col items-center gap-2 px-4 md:inset-x-auto md:bottom-6 md:end-6 md:items-end" />
    </RadixToast.Provider>
  );
}
