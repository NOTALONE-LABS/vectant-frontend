import { ArrowLeftRight, CandlestickChart, CircleHelp, CreditCard, Home, Layers, Percent, SlidersHorizontal, Users, Wallet, type LucideIcon } from "lucide-react";
import type { Permission, Product } from "@/lib/api/types";

export type NavId = "home" | "accounts" | "payments" | "cards" | "earn" | "borrow" | "trade" | "team" | "settings" | "help";

export interface NavItem {
  id: NavId;
  href: string;
  icon: LucideIcon;
  permission?: Permission;
  product?: Product;
}

const item = (id: NavId, icon: LucideIcon, permission?: Permission, product?: Product): NavItem => ({
  id,
  href: `/${id}`,
  icon,
  permission,
  product,
});

export const NAV: Record<NavId, NavItem> = {
  home: item("home", Home),
  accounts: item("accounts", Wallet, "accounts.view", "accounts"),
  payments: item("payments", ArrowLeftRight, "payments.view", "payments"),
  cards: item("cards", CreditCard, "cards.view", "cards"),
  earn: item("earn", Percent, "earn.view", "earn"),
  borrow: item("borrow", Layers, "borrow.view", "borrow"),
  trade: item("trade", CandlestickChart, "trade.view", "trade"),
  team: item("team", Users, "team.view"),
  settings: item("settings", SlidersHorizontal, "settings.view"),
  help: item("help", CircleHelp),
};

export const NAV_GROUPS: { id: "banking" | "capital"; items: NavId[] }[] = [
  { id: "banking", items: ["home", "accounts", "payments", "cards"] },
  { id: "capital", items: ["earn", "borrow", "trade"] },
];

export const TAB_ITEMS: NavId[] = ["home", "accounts", "cards"];
export const MORE_ITEMS: NavId[] = ["payments", "earn", "borrow", "trade", "team", "settings", "help"];
/** Sections that exist as routes but are not built yet. */
export const PLACEHOLDER_SECTIONS: NavId[] = ["payments", "cards", "earn", "borrow", "trade", "team", "settings", "help"];
