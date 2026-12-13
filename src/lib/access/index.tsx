"use client";

import type { ReactNode } from "react";
import { useMe } from "@/lib/api/queries";
import type { Permission, Product } from "@/lib/api/types";

/**
 * What this member can see and do. The server enforces access; this only keeps
 * the interface from offering things that would be refused. Things that are not
 * allowed are hidden, never shown disabled.
 */
export function useAccess() {
  const { data } = useMe();
  return {
    ready: Boolean(data),
    can: (permission: Permission) => Boolean(data?.permissions.includes(permission)),
    isAvailable: (product: Product) => Boolean(data?.capabilities.products.includes(product)),
  };
}

export function Gate({ permission, product, children }: { permission?: Permission; product?: Product; children: ReactNode }) {
  const { can, isAvailable } = useAccess();
  if (permission && !can(permission)) return null;
  if (product && !isAvailable(product)) return null;
  return <>{children}</>;
}
