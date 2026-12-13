"use client";

import { useAccess } from "@/lib/access";
import { useAppPathname } from "@/lib/i18n/navigation";
import { NAV, type NavId } from "./nav";

/** Navigation filtered by what the business and the member can use. Hidden, never disabled. */
export function useNav() {
  const { can, isAvailable } = useAccess();
  const pathname = useAppPathname();

  const visible = (id: NavId) => {
    const { permission, product } = NAV[id];
    return (!permission || can(permission)) && (!product || isAvailable(product));
  };
  const isActive = (id: NavId) => pathname === NAV[id].href || pathname.startsWith(`${NAV[id].href}/`);

  return { visible, isActive, filter: (ids: NavId[]) => ids.filter(visible) };
}
