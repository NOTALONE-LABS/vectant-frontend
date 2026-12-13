/** Shared by the settings pages and the settings mock. No React here. */

export interface BusinessDocument {
  id: string;
  name: string;
  detail: string;
  status: "verified" | "in_review" | "needed";
  fileName?: string;
  uploadedAt?: string;
}

export interface BusinessProfile {
  legalName: string;
  tradingName: string;
  registrationNumber: string;
  country: string;
  incorporatedOn: string;
  address: string;
  industry: string;
  website: string;
  email: string;
  phone: string;
  documents: BusinessDocument[];
}

export type EditableProfile = Pick<BusinessProfile, "tradingName" | "address" | "website" | "email" | "phone">;

export interface Passkey {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt?: string;
}

export interface SignedInSession {
  id: string;
  device: string;
  location: string;
  lastActiveAt: string;
  current: boolean;
}

export interface Security {
  passkeys: Passkey[];
  twoStep: { app: boolean; sms: boolean; phone: string };
  sessions: SignedInSession[];
  /** When each embedded wallet was last backed up, by wallet id. */
  walletBackups: Record<string, string>;
}

export const NOTIFICATION_EVENTS = ["approvals", "payments_sent", "payments_received", "payments_failed", "card_spend", "card_declined", "loan_health", "team", "security"] as const;
export type NotificationEvent = (typeof NOTIFICATION_EVENTS)[number];
export const CHANNELS = ["app", "email", "push"] as const;
export type Channel = (typeof CHANNELS)[number];
export type NotificationPrefs = Record<NotificationEvent, Record<Channel, boolean>>;
/** Security alerts are always sent. */
export const LOCKED_EVENTS: NotificationEvent[] = ["security"];

export interface Preferences {
  reportingCurrency: string;
  timeZone: string;
}

export const REPORTING_CURRENCIES = ["USD", "HKD", "SGD", "EUR", "GBP", "AED", "JPY", "PHP", "NGN", "KES", "GHS", "THB", "MYR", "IDR", "VND"];
export const TIME_ZONES = ["Asia/Hong_Kong", "Asia/Singapore", "Asia/Shanghai", "Europe/London", "Europe/Berlin", "America/New_York", "UTC"];
