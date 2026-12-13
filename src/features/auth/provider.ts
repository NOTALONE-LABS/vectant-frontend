/**
 * The one place sign-in talks to the identity provider.
 *
 * Production will use Privy: Google, email codes and passkeys, plus the embedded
 * self-custody wallets created at sign-up. Until the Privy SDK is added this
 * stand-in calls the preview API with the same steps, so swapping it means
 * replacing this file only; the screens depend on `AuthProvider`, not on Privy.
 */
import { api } from "@/lib/api/client";

export type AuthMethod = "google" | "passkey" | "email";
export type AuthNext = "code" | "second_factor" | "done";

export interface AuthStep {
  next: AuthNext;
  /** Opaque handle for the sign-in attempt, carried between steps. */
  ticket?: string;
  email?: string;
}

export interface AuthProvider {
  start(body: { method: AuthMethod; email?: string }): Promise<AuthStep>;
  verifyEmailCode(body: { ticket: string; code: string }): Promise<AuthStep>;
  resendEmailCode(ticket: string): Promise<unknown>;
  secondFactor(body: { ticket: string; method: "passkey" | "code"; code?: string }): Promise<AuthStep>;
}

export const authProvider: AuthProvider = {
  start: (body) => api.post<AuthStep>("/auth/start", body),
  verifyEmailCode: (body) => api.post<AuthStep>("/auth/code", body),
  resendEmailCode: (ticket) => api.post("/auth/resend", { ticket }),
  secondFactor: (body) => api.post<AuthStep>("/auth/second-factor", body),
};
