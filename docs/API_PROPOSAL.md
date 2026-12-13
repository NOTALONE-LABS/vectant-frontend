# Vectant API — proposal from the frontend

Status: **proposal for the backend team to review**. The web app runs today against a mock of this API, in `src/mocks/` (handlers under `src/mocks/handlers/`, data in `src/mocks/db/`). The TypeScript shapes the screens use are in `src/lib/api/types.ts`. The mock is the reference implementation: if you change a shape here, the mock and types change with it, so the frontend keeps working.

This document covers the conventions, sign-in, wallets, accounts, money movement and approvals in detail. The product areas (cards, earn, borrow, trade, team, settings, help) are listed at the end. Their exact shapes will be filled in from the mock once those screens are finished.

---

## 1. Conventions

| Topic | Rule |
|---|---|
| Base | `https://api.vectant.com/v1`. JSON in and out, UTF-8. |
| Auth | A session cookie (`HttpOnly`, `Secure`, `SameSite=Lax`) set by `POST /session`. The web app stores no tokens. |
| Business scope | Every request acts for the signed-in user's **current business**. Switch with `POST /businesses/switch`. |
| Language | The client sends `Accept-Language: en` or `zh-Hans`. Readable strings come back in that language: names of rails, arrival times, approval rules, timeline details and notification text. Codes and enums are never translated. |
| Money | `{ "amount": "1234.50", "asset": "USD" }`. Amounts are **decimal strings**, never floats. The sign is from the business's point of view, so money going out is negative. Fiat amounts use the currency's minor units (JPY, IDR and VND have none). Crypto amounts can have up to 8 decimals in requests, or the chain's full precision. |
| Time | ISO 8601 UTC (`2026-12-13T09:30:00Z`). The client formats times in the user's time zone. |
| IDs | Opaque strings. The client never parses them. |
| Lists | `{ "items": [...], "nextCursor": "…", "total": 123 }`. Pass `?cursor=` and `?limit=` (default 25, max 100). Short, bounded lists can return `{ items, total: Money }` instead, with the total in the reporting currency. |
| Writes | Every `POST`, `PATCH` and `DELETE` carries an `Idempotency-Key` header (a UUID). The client reuses the key when it retries. If the server sees a key again, it returns the original response. |
| Errors | The status code plus `{ "code": "insufficient_funds", "params": {…}, "supportRef": "VT-7K2Q-91" }`. The client maps `code` to copy it owns. **Every 5xx must carry a `supportRef`**, which the user can quote to support. |
| Step-up | A sensitive action without a recent identity check returns `403 { "code": "step_up_required" }`. The client runs "Confirm it's you" (`POST /step-up`) and repeats the request with the `Step-Up-Token` header. |
| Permissions | `GET /me` returns `permissions[]` and `capabilities`. The client **hides** anything not allowed. The server still has to enforce every rule. |
| Realtime | Server-sent events at `GET /events`, for transaction status changes, approvals, notifications and card authorisations. Trade data comes over a WebSocket at `/stream`. Until these exist, the client polls. |

### Error codes the client already understands

`insufficient_funds`, `invalid_amount`, `forbidden`, `not_found`, `not_pending`, `not_cancellable`, `invalid_code`, `invalid_currency`, `already_open`, `step_up_required`, `quote_expired`, `network`.

Any other code shows a generic message with the support reference. Please send new codes to the frontend so they get proper copy in both languages.

---

## 2. Sign-in, session and step-up

Sign-in uses **Privy**: Google, email code or passkey, with 2FA. Privy runs in the browser and returns an access token. The backend checks that token and starts its own session.

| Method | Path | Body | Returns |
|---|---|---|---|
| `POST` | `/session` | `{ privyToken }` | `200`, sets the cookie, returns `Me`. `401 { code: "invalid_token" }` if Privy rejects it. If the account is new, `Me.business` is missing and the client starts onboarding. |
| `DELETE` | `/session` | — | `204`, clears the cookie |
| `GET` | `/me` | — | `Me` (see `types.ts`) |
| `POST` | `/step-up` | `{ method: "passkey", assertion }` or `{ method: "totp", code }` | `{ token, expiresAt }`. The token lasts 5 minutes and is single-purpose. `400 { code: "invalid_code" }` on a wrong code. |
| `POST` | `/businesses/switch` | `{ businessId }` | `Me` |
| `GET` | `/invites/{token}` | — | `{ business, invitedBy, role, email }` |
| `POST` | `/invites/{token}/accept` | — | `Me` |

**Actions that need step-up:** sending to anyone other than yourself, approving, revealing card details, issuing a card, changing limits or policies, changing roles, inviting members, exporting a wallet backup, and changing security settings. Transfers and conversions between your own holdings **do not** need it.

---

## 3. Wallets are non-custodial

Every user gets an **embedded, non-custodial wallet** at sign-up, with one Ethereum and one Aptos address. The keys stay in the user's wallet (Privy embedded wallets) and **never reach Vectant**. That has four consequences for the API:

1. **The client creates the wallet, and the server records it.** During onboarding, the client creates the embedded wallets through Privy and registers the public addresses.
2. **Wallets are read-only on the server.** It indexes balances and history from the chain, with prices from the rates feed.
3. **The user signs outgoing crypto in the browser.** The server prepares the transaction, runs the checks (sanctions screening, approvals, limits), and records the result. It never signs.
4. **Approvals still apply.** A wallet send over the approval threshold is approved first, and the person who started it signs afterwards.

| Method | Path | Body | Returns |
|---|---|---|---|
| `GET` | `/wallets` | — | `{ items: Wallet[], total }` |
| `GET` | `/wallets/{id}` | — | `Wallet` |
| `POST` | `/wallets` | `{ chain: "ethereum" \| "aptos", address, provider: "privy", name? }` | `Wallet`. `409 { code: "already_registered" }` if the address is already recorded. |
| `PATCH` | `/wallets/{id}` | `{ name }` | `Wallet` |

### Sending from a wallet

```
POST /wallet-transactions/prepare
  { fromHoldingId, to: { recipientId, methodId } | { address: { chain, value } } | { toHoldingId }, amount: Money, reference? }
→ 200 { id, status: "ready_to_sign" | "pending_approval",
        unsigned: { chain, payload },         // present only when ready_to_sign
        networkFee: Money, expiresAt, approval? }

POST /wallet-transactions/{id}/signed
  { signedTransaction } or { txHash }        // the client signs and either sends the signed bytes or broadcasts itself
→ 200 Transaction (status "processing"; it moves to "completed" once confirmed on chain)

POST /wallet-transactions/{id}/cancel        → 204 (the user rejected the signature, or gave up)
```

When approvals are needed, `prepare` returns `pending_approval`. Once the transaction is approved, `GET /wallet-transactions/{id}` returns `ready_to_sign` with the `unsigned` payload. The initiator also gets a notification that the transaction is ready to sign.

---

## 4. Named virtual accounts

There are 15 launch currencies:

| Currency | Jurisdiction | Rails, and the details a payer receives |
|---|---|---|
| USD | United States | ACH and Fedwire (routing and account number); SWIFT |
| EUR | Lithuania | SEPA (IBAN and BIC); SWIFT |
| GBP | United Kingdom | Faster Payments and Bacs (sort code and account number); SWIFT |
| AED | United Arab Emirates | UAEFTS (IBAN); SWIFT |
| HKD | Hong Kong | FPS and CHATS (bank code, account number, FPS ID); SWIFT |
| SGD | Singapore | FAST and PayNow (bank code, account number, UEN) |
| JPY | Japan | Zengin (bank, branch, account type, account number) |
| PHP | Philippines | InstaPay and PESONet |
| THB | Thailand | PromptPay and local transfer |
| MYR | Malaysia | DuitNow and IBG |
| IDR | Indonesia | BI-FAST (virtual account number) |
| VND | Vietnam | NAPAS 247 |
| NGN | Nigeria | NIP (NUBAN) |
| KES | Kenya | PesaLink and EFT; M-Pesa (paybill number and account reference) |
| GHS | Ghana | GhIPSS; mobile money |

The jurisdictions for EUR and the other partner-held accounts are placeholders. Please confirm each one against the banking partner. The catalogue the client uses is `src/mocks/db/account-products.ts`.

| Method | Path | Body | Returns |
|---|---|---|---|
| `GET` | `/accounts/products` | — | `{ items: AccountProduct[] }`. The catalogue, with `opened` and `available` for this business. |
| `GET` | `/accounts` | — | `{ items: CashAccount[], total }` |
| `GET` | `/accounts/{id}` | — | `CashAccount`. Each rail lists its `details[]` as ready-to-show `{ label, value, copy }` pairs, so the client needs no per-country formatting. |
| `POST` | `/accounts` | `{ currency, name? }` | `CashAccount` with `status: "pending"` until the partner issues the details. Errors: `400 invalid_currency`, `409 already_open`. |
| `PATCH` | `/accounts/{id}` | `{ name }` | `CashAccount` |
| `GET` | `/accounts/{id}/statements` | `?month=2026-11` | `{ items: { month, url }[] }`. The `url` is a short-lived signed PDF link. |

---

## 5. Balances, rates and holdings

| Method | Path | Returns |
|---|---|---|
| `GET` | `/balances/summary` | `BalanceSummary`. The total is in the reporting currency. `borrowed` is negative and is not counted in `total`. |
| `GET` | `/cashflow?period=30d\|90d\|12m` | `Cashflow` |
| `GET` | `/holdings` | `{ items: Holding[] }`, covering all cash and crypto in one list. This is the source for every "From" and "To" picker. |
| `GET` | `/rates` | `{ [asset]: string }`, the price of 1 unit in the reporting currency. Must be at most 30 seconds old. |
| `GET` | `/attention` | `{ items: AttentionItem[] }`, the Home "needs your attention" list, ordered by the server. |

---

## 6. Money movement

### Quotes

`POST /quotes { from, to, amount, side: "send" | "receive", route: "internal" | "external" }` returns a `Quote`. The rate is held until `expiresAt`, usually 30 seconds, and the client asks for a new quote just before it expires. `arrival` is a readable sentence in the request's language.

### Payments to others (fiat)

`POST /payments` takes a `SendRequest` and the `Step-Up-Token` header, and returns a `Transaction`:

- `status: "pending_approval"` when a policy applies; `approval` lists who still needs to decide.
- `status: "scheduled"` when `scheduledFor` is set.
- otherwise `processing`, then `completed` or `failed` (with `failureReason` and `supportRef`).

### Between your own holdings

`POST /transfers` takes a `TransferRequest` (with or without conversion) and returns a `Transaction`. It needs **no step-up and no approval**. Conversions follow these rules, and the server should return `400 { code: "conversion_not_supported" }` for anything else:

| | to cash | to USDC | to ETH / APT |
|---|---|---|---|
| **from cash** | yes | yes | no: convert to USDC first |
| **from USDC** | yes | — | yes |
| **from ETH / APT** | no | yes | yes |

Moving money out of a wallet goes through §3 instead, because the user has to sign.

### Others

| Method | Path | Notes |
|---|---|---|
| `POST` | `/payments/batch` | Takes a CSV upload or `{ rows[] }` and returns a batch with a result per row. One approval covers the whole batch. |
| `GET` | `/payments/scheduled` | Upcoming scheduled and recurring payments |
| `POST` | `/transactions/{id}/cancel` | For scheduled payments, or ones waiting for approval. `409 not_cancellable` otherwise. |
| `POST` | `/qr/parse` | `{ payload }`, a scanned QR string such as EMVCo, PayNow, PromptPay, DuitNow, FPS or QRIS. Returns `{ recipient, amount?, currency, reference? }` ready for the Send flow. |

### Transactions

- `GET /transactions` accepts the filters `q`, `kind`, `status`, `accountId`, `cardId` and `recipientId`, plus `from`/`to` dates and `cursor`. It returns a `Page<Transaction>`.
- `GET /transactions/{id}` returns a `Transaction` with its `timeline[]`. The timeline steps already have their state and readable `detail`, so the client draws them without any logic of its own.
- `GET /transactions/export?…filters&format=csv` returns a file.

### Approvals

| Method | Path | Notes |
|---|---|---|
| `GET` | `/approvals` | Transactions waiting for the current member's decision |
| `POST` | `/approvals/{id}/approve` | Needs step-up. Returns the updated `Transaction`. |
| `POST` | `/approvals/{id}/reject` | `{ reason? }`. Needs step-up. |

The default policy is that sends over US$10,000 (in reporting-currency value) need 2 approvals from Finance or Owner. The initiator cannot approve their own payment. Policies are set under `/policies` (see §8).

### Recipients

`GET /recipients`, `POST /recipients`, `GET /recipients/{id}`, `PATCH /recipients/{id}` and `DELETE /recipients/{id}`.

A recipient has `methods[]` of three kinds: `bank`, `wallet` and `vectant` (another Vectant business, paid instantly and free). The server checks bank details against the local format (IBAN checksum, NUBAN, sort code and so on) and answers `422 { code: "invalid_details", params: { field } }` when they fail. The first payment to a new method needs step-up.

---

## 7. Notifications

- `GET /notifications` returns a `Page<Notification>`.
- `POST /notifications/read` takes `{ ids[] }` or `{ all: true }`.
- `GET` and `PUT /notification-preferences` read and write per-channel settings (in-app, email, push) for each event type.

---

## 8. Product areas — endpoint list (shapes to follow from the mock)

| Area | Endpoints |
|---|---|
| Onboarding (KYB) | `GET/PATCH /onboarding` · `POST /onboarding/documents` (multipart) · `POST /onboarding/submit` · `GET /onboarding/status` |
| Cards | `GET/POST /cards` · `GET/PATCH /cards/{id}` · `POST /cards/{id}/freeze` · `POST /cards/{id}/unfreeze` · `POST /cards/{id}/reveal` (step-up; returns a short-lived token for the card partner's secure iframe — PAN/CVV never pass through Vectant's API) |
| Earn | `GET /earn/products` · `GET /earn/positions` · `POST /earn/deposits` · `POST /earn/redemptions` |
| Borrow | `GET /loans` · `GET /loans/{id}` · `POST /loans/quote` · `POST /loans` · `POST /loans/{id}/repay` · `POST /loans/{id}/collateral` |
| Trade | `GET /markets?class=` · `GET /markets/{symbol}` · `GET /markets/{symbol}/candles?interval=` · `POST /orders` · `GET /orders` · `DELETE /orders/{id}` · `GET /positions` · `WS /stream` |
| Team | `GET/POST /members` · `PATCH/DELETE /members/{id}` · `GET /roles` · `GET/PUT /policies` · `GET /audit` |
| Settings | `GET/PATCH /business` · `GET/PATCH /preferences` · `GET /security` (passkeys, 2FA, sessions) · `DELETE /security/sessions/{id}` |
| Help and chat | `GET /help/articles?q=` · `GET /help/articles/{slug}` · `POST /chat/conversations` · `POST /chat/conversations/{id}/messages` · SSE for replies · `POST /chat/conversations/{id}/handover` |

---

## 9. Questions for the backend team

1. **Card details:** can the card partner provide a secure iframe or SDK, so that card numbers never touch our servers? The frontend assumes it can.
2. **Wallet broadcast:** should the client broadcast the signed transaction itself, or send the signed bytes to the server? The frontend can do either; we suggest the server does it, for one audit trail.
3. **Gas on Ethereum:** is it sponsored (paymaster) or paid by the user in ETH? This changes the "network fee" line on the signing step.
4. **Realtime:** is SSE acceptable for `/events`?
5. **Step-up token:** is the single-purpose, 5-minute token acceptable to compliance?
