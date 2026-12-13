import type { Verification } from "@/lib/api/types";

/** The business verification application. Saved as the user goes, so it can be resumed. */
export interface Application {
  step: number;
  business: {
    legalName: string;
    tradingName: string;
    country: string;
    registrationNumber: string;
    incorporatedOn: string;
    industry: string;
    website: string;
    address: string;
  };
  people: Person[];
  documents: DocumentItem[];
  products: ApplicationProduct[];
  /** The self-custody Ethereum and Aptos wallets made for the business during sign-up. */
  wallets?: { chain: "Ethereum" | "Aptos"; address: string }[];
  savedAt?: string;
  submittedAt?: string;
}

export type PersonRole = "director" | "owner" | "both";

export interface Person {
  id: string;
  name: string;
  email: string;
  role: PersonRole;
  /** Percentage owned, for owners. */
  ownership?: string;
  /** Identity check: the person gets a link to scan their ID and a selfie. */
  identity: "not_started" | "sent" | "verified";
  isYou?: boolean;
}

export type DocumentKind = "incorporation" | "register" | "address" | "ownership";

export interface DocumentItem {
  kind: DocumentKind;
  file?: { name: string; size: number };
  status: "missing" | "uploaded" | "accepted" | "rejected";
}

export type ApplicationProduct = "accounts" | "cards" | "earn" | "borrow" | "trade";

export interface Requirement {
  id: string;
  title: string;
  detail: string;
  href: string;
}

export interface VerificationStatus {
  verification: Verification;
  submittedAt?: string;
  requirements: Requirement[];
  reason?: string;
}

export type ChecklistKey = "verify" | "fund" | "invite" | "card";

export interface Checklist {
  items: { key: ChecklistKey; done: boolean }[];
}
