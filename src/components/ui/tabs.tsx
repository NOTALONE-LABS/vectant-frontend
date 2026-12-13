"use client";

import * as RadixTabs from "@radix-ui/react-tabs";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Tabs = RadixTabs.Root;
export const TabsContent = RadixTabs.Content;

/** Underline tabs. The list scrolls sideways on narrow screens. */
export function TabsList({ items, className }: { items: { value: string; label: ReactNode; count?: number }[]; className?: string }) {
  return (
    <RadixTabs.List className={cn("-mx-4 flex gap-1 overflow-x-auto border-b border-border px-4 md:mx-0 md:px-0", className)}>
      {items.map((item) => (
        <RadixTabs.Trigger
          key={item.value}
          value={item.value}
          className="relative flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 font-medium text-text-muted transition-colors duration-fast hover:text-text data-[state=active]:text-text after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-accent after:opacity-0 after:transition-opacity after:duration-base data-[state=active]:after:opacity-100"
        >
          {item.label}
          {item.count !== undefined && <span className="num rounded-full bg-surface-sunken px-1.5 text-caption text-text-muted">{item.count}</span>}
        </RadixTabs.Trigger>
      ))}
    </RadixTabs.List>
  );
}
