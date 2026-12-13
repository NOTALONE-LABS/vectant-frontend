import type { Money } from "@/lib/money";

export type CardType = "virtual" | "physical";
export type CardStatus = "active" | "frozen";
export type CardControlKey = "online" | "abroad" | "atm" | "gambling";

export interface CardControl {
  key: CardControlKey;
  on: boolean;
  /** Set by company policy: shown off, with the reason, and cannot be changed here. */
  locked?: boolean;
}

export interface PayCard {
  id: string;
  label: string;
  holder: { id: string; name: string };
  type: CardType;
  last4: string;
  /** MM/YY. Only shown on the face of virtual cards; physical cards are numberless. */
  expiry: string;
  status: CardStatus;
  spent: Money;
  monthlyLimit: Money;
  perPaymentLimit: Money;
  resetsOn: string;
  funding: { holdingId: string; asset: string; place: string };
  controls: CardControl[];
  /** A physical card still on its way. The virtual copy works in the meantime. */
  delivery?: { address: string; arrivesBy: string };
  createdAt: string;
  /** What the signed-in member may do with this card. */
  can: { manage: boolean; freeze: boolean; reveal: boolean };
}

export interface CardList {
  items: PayCard[];
  summary: { spent: Money; active: number; total: number; funding?: Money };
}

/** Returned once, after the identity check. Never cached, never stored. */
export interface CardSecrets {
  number: string;
  expiry: string;
  cvc: string;
}

export interface IssueCardRequest {
  holderId: string;
  type: CardType;
  holdingId: string;
  monthlyLimit: string;
  perPaymentLimit: string;
  label?: string;
  address?: string;
}
