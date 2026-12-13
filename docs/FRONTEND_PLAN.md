# Vectant — Frontend Plan

Business neobank web app: crypto wallets (Aptos, Ethereum), named virtual accounts, payments, cards, yield, credit, QR pay, team access, and trading. One responsive web app for desktop and mobile, in English and Chinese at launch.

This document covers the frontend only. Every backend capability is assumed to arrive through Vectant's own API, which wraps the partner integrations; the frontend never talks to a partner directly except where compliance requires it (card details, KYC capture).

---

## 1. Product principles

These decide every trade-off later in the document.

1. **One balance sheet, many rails.** A business thinks "how much do we have and where", not "fiat vs. crypto". Virtual accounts and wallets live side by side under one *Accounts* area, valued in one reporting currency.
2. **One way to move money.** Send, transfer, convert, receive and scan-to-pay all start from a single **Move money** action that is always visible. The user picks *what* they want to do; the app works out the rail.
3. **Five destinations, not ten features.** The ten capabilities collapse into a handful of top-level areas. Anything a user touches less than weekly sits one level down.
4. **Show only what this business can use.** Navigation, actions and form options are driven by a capabilities payload (jurisdiction, KYB tier, enabled products, the member's role). No dead ends, no greyed-out forests.
5. **Calm by default, dense on demand.** Generous whitespace, one primary action per screen, progressive disclosure. Trading is the one place that gets a dense "pro" layout — and it is opt-in.
6. **Every money action is reviewable and reversible until it isn't.** Every flow ends with a review step that states amount, fees, FX rate, arrival time and who must approve. Irreversible steps say so.
7. **Mobile is a first-class surface**, not a shrunken desktop: bottom navigation, sheets instead of modals, thumb-reach primary buttons, camera for QR.

---

## 2. Information architecture

### 2.1 Top-level navigation

| Area | Contains | Capabilities covered |
|---|---|---|
| **Home** | Total balance, cash-flow snapshot, pending approvals, recent activity, setup checklist | — |
| **Accounts** | Virtual accounts (by currency/jurisdiction), crypto wallets (Ethereum, Aptos), per-account activity, statements | 1, 2 |
| **Payments** | Send, recipients, batch/payroll payouts, scheduled & recurring, approvals queue, QR pay history | 3, 4, 8 |
| **Cards** | Card list, issue card, limits and controls, card transactions | 5 |
| **Earn** | Yield products, positions, accrued returns | 6 |
| **Borrow** | Credit lines against assets, collateral health, repayments | 7 |
| **Trade** | Spot and perps across crypto, stocks, bonds, commodities; portfolio, orders | 10 |
| **Team** *(workspace menu)* | Members, roles, approval policies, audit log | 9 |
| **Settings** *(workspace menu)* | Business profile, verification, security, notifications, language, API keys/integrations | — |

**Desktop:** slim left sidebar, three quiet groups — *Banking* (Home, Accounts, Payments, Cards), *Capital* (Earn, Borrow, Trade), and the workspace menu pinned to the bottom (business switcher, Team, Settings, language, sign out). Collapsible to icons. A persistent **Move money** button sits at the top of the sidebar.

**Mobile:** bottom tab bar with five slots — Home · Accounts · **Move money (centre)** · Cards · More. *More* opens a sheet with Payments, Earn, Borrow, Trade, Team, Settings. The top bar holds the business switcher, notifications and search.

**Global elements**
- **Move money** launcher: Send · Transfer between my accounts · Convert · Receive / add funds · Scan to pay.
- **Command palette / search** (`⌘K`, search icon on mobile): jump to any page, account, recipient or transaction; start any action.
- **Notifications inbox**: approvals requested, payments settled or failed, collateral warnings, card declines.
- **Business switcher**: for users who belong to more than one business.

### 2.2 Route map

```
/[locale]
├── (public)
│   ├── /login                    Google · passkey · email (via Privy)
│   ├── /invite/[token]           Accept a team invite
│   └── /legal/*
├── (onboarding)
│   ├── /onboarding               Resume-anywhere KYB wizard
│   └── /onboarding/status        Under review / action required
└── (app)                         Authenticated shell
    ├── /home
    ├── /accounts
    │   ├── /accounts/[id]              Virtual account: details, activity, statements
    │   ├── /accounts/wallets/[id]      Wallet: assets, addresses, activity
    │   └── /accounts/new               Open a virtual account / create a wallet
    ├── /payments
    │   ├── /payments/activity
    │   ├── /payments/recipients(/[id])
    │   ├── /payments/batch(/[id])      CSV / payroll payouts
    │   ├── /payments/scheduled
    │   └── /payments/approvals
    ├── /cards
    │   └── /cards/[id]
    ├── /earn
    │   └── /earn/[productId]
    ├── /borrow
    │   └── /borrow/[loanId]
    ├── /trade
    │   ├── /trade/[market]             Simple or pro view of one instrument
    │   ├── /trade/portfolio
    │   └── /trade/orders
    ├── /team
    │   ├── /team/members
    │   ├── /team/roles
    │   ├── /team/policies              Approval rules
    │   └── /team/audit
    ├── /settings/*
    └── /transactions/[id]              Universal transaction detail (deep-linkable)
```

Money-movement flows (`send`, `transfer`, `convert`, `receive`, `scan`) are **overlay routes** (intercepted routes rendering as a full-height sheet on mobile and a focused panel on desktop). They can be opened from anywhere, keep the page underneath, and remain deep-linkable (`/move/send?from=…`).

---

## 3. Screens and flows

### 3.1 Sign-in and onboarding

- **Sign-in:** Google, passkey, email OTP through Privy. Step-up 2FA (passkey or TOTP) is enforced at sensitive actions, not just at login.
- **KYB wizard:** business details → ownership and directors (UBOs) → documents → identity checks for principals (partner SDK embedded) → product selection → review. Autosave on every step, resumable from any device, clear progress indicator.
- **Review states:** *in review*, *action required* (with a precise list of what is missing), *approved*, *rejected*. While in review the user lands in the real app in a read-only **preview state** with a setup checklist, rather than being stuck on a waiting page.
- **Invite acceptance:** invited members skip KYB, complete personal verification only if their role requires it.

### 3.2 Home

- Total balance in reporting currency, split Cash · Crypto · Invested · Borrowed.
- Money in / money out over a selectable period.
- **Needs attention**: approvals waiting for me, failed payments, collateral warnings, verification requests.
- Recent activity (unified across all rails) and quick actions.
- First-run: setup checklist (fund account, add a teammate, issue a card).

### 3.3 Accounts

- List grouped as **Cash accounts** (per currency, with a jurisdiction flag and account-name) and **Crypto wallets** (per chain). Each row: name, balance, reporting-currency value.
- **Virtual account detail:** account holder name, local details per rail (IBAN / routing + account number / etc.) with copy and "share details" (PDF/link); activity; statements export.
- **Wallet detail:** asset list, deposit address with QR and an explicit network warning, activity with explorer links.
- **Open new:** pick currency/jurisdiction or chain; only eligible options appear, each with expected provisioning time.

### 3.4 Move money (the core flow)

A single four-step pattern shared by every movement type:

1. **From / To** — source account, then destination: my account, saved recipient, new recipient (bank details, wallet address, or a Vectant business by handle).
2. **Amount** — enter in either currency; live quote with FX rate, fee, and arrival estimate. Quote expiry is shown as a quiet countdown.
3. **Review** — plain-language summary, who needs to approve, irreversible-warning for on-chain sends.
4. **Confirm** — step-up authentication, then a result screen with tracking timeline.

Variants reuse the same shell:
- **Transfer** between own accounts (skips recipient step; becomes *Convert* automatically when currencies differ).
- **Receive** — shows account details or deposit address; optional payment-request link.
- **Scan to pay** — camera scanner (mobile-first; desktop shows "open on your phone" handoff QR). Parses the local QR standard for the supported jurisdiction, prefills merchant and amount, then drops into step 3. Hidden where unsupported.
- **Batch payouts** — CSV upload or pick from recipients, row-level validation with inline fixes, totals by currency, one approval for the batch.

**Recipients:** businesses and individuals (employees, contractors), each with one or more payout methods (bank, wallet). New crypto addresses get a first-use confirmation and optional allow-listing.

**Approvals:** any action that exceeds the member's limits becomes a *request*. Approvers see a queue with full context and approve/reject (with step-up auth); requesters see status on the transaction timeline.

### 3.5 Cards

- Card tiles (virtual / physical) with holder, last four, status, spend vs. limit.
- Issue a card: holder → type → funding source → limits (per-transaction, daily, monthly, merchant categories).
- Card detail: freeze/unfreeze, reveal details (rendered inside the card partner's secure iframe — card numbers never touch our JavaScript), add to Apple/Google wallet, replace, transactions.

### 3.6 Earn

- Product cards: asset, indicative rate, term/lock-up, risk note, provider.
- Product detail: how the yield is generated, rate history, fees, withdrawal terms.
- Subscribe / redeem using the Move-money shell. Positions view with accrued and paid-out returns.
- Rates are always labelled variable/fixed and never presented as guaranteed.

### 3.7 Borrow

- Available credit computed from eligible collateral.
- Borrow flow: collateral → amount (LTV slider with live health indicator) → terms → review.
- Loan detail: outstanding, interest accrued, **health meter** with liquidation threshold, add collateral / repay shortcuts.
- Health warnings surface on Home and in notifications well before the threshold.

### 3.8 Trade

- **Markets:** searchable list with tabs — Crypto · Stocks · Bonds · Commodities — and a Spot / Perps filter; watchlist.
- **Simple view (default):** price chart, Buy/Sell with amount, review. Suitable for treasury conversions.
- **Pro view (toggle, remembered):** chart, order book, trades, order ticket (market / limit / stop, leverage and margin mode for perps), positions and open orders. Resizable panels on desktop; tabbed panels on mobile.
- **Portfolio:** holdings, P&L, margin usage, funding payments. **Orders:** open and history.
- Market-hours state for traditional assets; mandatory risk acknowledgement before a member's first perps trade.

### 3.9 Team

- **Members:** invite by email, assign role, set personal limits, suspend/remove.
- **Roles:** presets — Owner, Admin, Finance (pay and approve), Trader, Cardholder, Viewer/Accountant — plus custom roles built from a permission matrix (per area: view / initiate / approve / manage).
- **Approval policies:** rule builder, e.g. "Payments above 10,000 USD need 2 of Finance".
- **Audit log:** filterable, exportable record of who did what and when.

### 3.10 Settings

Business profile and verification documents · security (passkeys, 2FA, sessions and devices) · notifications · language, reporting currency, time zone, theme · integrations (accounting export, API keys — later).

### 3.11 Cross-cutting states

Every data view ships with four designed states: **loading** (skeletons matching final layout), **empty** (explains the feature and offers the first action), **error** (what happened, retry, support reference), and **restricted** (why it's unavailable: role, jurisdiction, or verification pending — with the next step).

---

## 4. Design system

- **Look:** quiet, near-monochrome surfaces, one accent colour, colour reserved for meaning (positive, negative, warning). Large numeric typography for balances; tabular figures everywhere numbers align.
- **Themes:** light and dark from day one via semantic CSS-variable tokens (`--surface`, `--text-muted`, `--accent`, …); no raw colour values in components.
- **Type:** Inter (or Geist) for Latin; system CJK stack (PingFang SC, Noto Sans SC, Microsoft YaHei) to avoid shipping multi-megabyte Chinese fonts. Line-height and weight tuned per script.
- **Layout:** 4 px spacing grid; breakpoints at 640 / 768 / 1024 / 1280; content max-width on wide screens; safe-area insets on mobile.
- **Core components:** Button, Input, AmountInput (currency-aware), AssetIcon, AccountPicker, RecipientPicker, Sheet/Dialog (adaptive), DataTable (becomes a card list on mobile), Timeline, StatTile, HealthMeter, Stepper, Toast, EmptyState, PermissionGate, Skeleton.
- **Motion:** short and functional (150–250 ms), honours `prefers-reduced-motion`.
- **Accessibility:** WCAG 2.2 AA — full keyboard paths, visible focus, screen-reader labels on all money values, 44 px touch targets, colour never the sole signal.
- **Tooling:** Storybook as the living component catalogue, with visual regression on core components.

---

## 5. Internationalisation

- **Launch locales:** `en`, `zh-Hans`. Structure allows `zh-Hant` and others without code changes.
- **Routing:** locale prefix (`/en/…`, `/zh/…`); first visit resolved from browser language, then stored on the user profile so it follows them across devices.
- **Messages:** ICU message format, one namespace per feature, keys typed at compile time; no string concatenation, no text baked into images. CI fails on missing keys.
- **Formatting:** all numbers, currencies, dates and relative times through `Intl` with the active locale; crypto amounts use per-asset precision rules. Dates always show the time zone where money cut-offs matter.
- **Layout resilience:** components tolerate ±40 % text length; no fixed-width labels.
- **Content beyond UI strings:** backend error codes mapped to localised messages on the client; legal documents and emails versioned per locale; names and addresses stored and displayed in native order.
- **Workflow:** English is source of truth; strings flow to a translation platform; pseudo-locale in development to catch hard-coded text.

---

## 6. Technical architecture

### 6.1 Stack

| Concern | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + React + TypeScript (strict)** | Locale routing, nested layouts, intercepted routes for flow overlays, good code-splitting per area |
| Styling | **Tailwind CSS + Radix primitives (shadcn/ui pattern)** | Owned, themeable components; accessible primitives |
| Server state | **TanStack Query** | Caching, optimistic updates, polling/invalidation for balances and statuses |
| Client state | **Zustand** (small, per-feature) + URL state for filters | Keep global state minimal |
| Forms | **React Hook Form + Zod** | Shared schemas between validation and API types |
| API client | **Generated from OpenAPI** (typed) | Contract-first; no hand-written fetch calls |
| Real-time | **WebSocket** for market data and order updates; SSE/polling for payment status | Isolated behind a subscription hook |
| Auth | **Privy** (Google, passkey, email) + session from Vectant backend | Matches the stated login methods |
| Chains | **viem** (Ethereum), **Aptos TS SDK** | Address validation, formatting, explorer links, optional external-wallet connect |
| i18n | **next-intl** | ICU, typed keys, App Router support |
| Charts | **TradingView Lightweight Charts** (trading), **Recharts/visx** (dashboards) | Performance where it matters |
| QR | Native `BarcodeDetector` with **zxing-wasm** fallback | Works across iOS Safari and Android Chrome |
| Mobile | **PWA** (installable, app icon, offline shell) | App-like without a native build; wrap later if needed |
| Testing | **Vitest + Testing Library**, **Playwright**, **MSW**, Storybook visual tests | See §8 |
| Observability | Sentry (errors, performance), product analytics with PII scrubbing | — |

### 6.2 Project structure

```
src/
├── app/[locale]/(public|onboarding|app)/…   Routes and layouts only — thin
├── features/                                 One folder per product area
│   ├── accounts/  payments/  cards/  earn/  borrow/  trade/  team/  onboarding/
│   │   └── components/ · hooks/ · api/ · schemas/ · messages/
├── components/ui/                            Design-system primitives
├── components/shared/                        AmountInput, AccountPicker, …
├── lib/
│   ├── api/            Generated client, query keys, error mapping
│   ├── auth/           Session, step-up auth
│   ├── permissions/    can(), <PermissionGate>
│   ├── capabilities/   Jurisdiction / product gating
│   ├── money/          Decimal maths, formatting, asset registry
│   ├── chains/         Ethereum and Aptos adapters behind one interface
│   └── i18n/
├── mocks/              MSW handlers and fixtures
└── styles/             Tokens, themes
```

Features may import from `lib` and `components`, never from each other; cross-feature needs are lifted into `shared`. Enforced by lint rules.

### 6.3 Key technical decisions

- **Money is never a float.** Amounts travel as strings in minor units / base units and are handled with a decimal library; one `Money` type and one `<Amount>` component render every value.
- **Capabilities + permissions as data.** On load the app fetches `{ products, jurisdictions, limits, role permissions }`. Navigation, the Move-money launcher and every action button read from it through `can('payments.initiate')` / `isAvailable('qrPay')`. The server remains the enforcer; the client only avoids offering what will be refused.
- **Chain abstraction.** A `ChainAdapter` interface (validate address, format amount, explorer URL, estimate fee) with Ethereum and Aptos implementations, so adding a chain is additive.
- **Unified transaction model.** One `Transaction` shape with a `kind` discriminator and a status timeline powers the activity lists and `/transactions/[id]` for every rail.
- **Mock-first development.** MSW serves realistic fixtures from the OpenAPI contract, so the frontend can be built and demoed before partner integrations land, and E2E tests stay deterministic.
- **Feature flags** for staged rollout of each product area and per-jurisdiction availability.

### 6.4 Security (frontend responsibilities)

- Session in `HttpOnly`, `Secure`, `SameSite` cookies; no tokens in `localStorage`.
- **Step-up authentication** on: sending money, adding a recipient, revealing card details, changing roles or policies, creating API keys.
- Strict Content-Security-Policy; card data and KYC capture isolated in partner iframes/SDKs.
- Idle timeout with warning; device and session list with remote sign-out.
- Anti-mistake guards: address checksum validation, clipboard-swap warning on pasted addresses, network mismatch warnings, first-time-recipient confirmation.
- Idempotency keys on every mutating request so retries and double-clicks cannot duplicate a payment.
- Dependency auditing and locked versions in CI; no third-party scripts on authenticated pages beyond the vetted list.

### 6.5 Performance targets

- LCP < 2.0 s and INP < 200 ms on a mid-range phone over 4G for Home and Accounts.
- Initial JS for the app shell ≤ 180 kB gzipped; Trade, charts, QR scanner and chain SDKs are lazy-loaded.
- Lists virtualised beyond 100 rows; market data updates batched to animation frames.

---

## 7. Delivery phases

Each phase ends in something demoable against mocks, then wired to the real API as endpoints become available.

| Phase | Scope | Outcome |
|---|---|---|
| **0 · Foundation** | Repo setup, CI, design tokens, core components, app shell (sidebar / bottom nav), i18n plumbing with `en` + `zh-Hans`, MSW, auth skeleton | Navigable empty app in two languages, light/dark |
| **1 · Identity** | Sign-in, KYB onboarding wizard, review states, business switcher, capabilities and permissions framework | A business can sign up and reach a gated app |
| **2 · Core banking** | Home, Accounts (virtual accounts + wallets), Move money (send, transfer, convert, receive), recipients, transaction detail, notifications | The neobank MVP |
| **3 · Team & control** | Members, roles, approval policies, approvals queue, audit log, step-up auth everywhere | Safe for multi-person businesses |
| **4 · Cards & QR** | Card issuing and controls, card activity, scan-to-pay, PWA install | Spend products live |
| **5 · Capital** | Earn, Borrow | Treasury products live |
| **6 · Trade** | Markets, simple view, pro view, portfolio, orders, real-time data | Trading live |
| **7 · Scale** | Batch/payroll payouts, scheduled payments, statements/exports, accounting integrations, additional locales | Depth and polish |

Running through every phase: accessibility checks, translation completeness, performance budgets, and security review of each new money-moving flow.

---

## 8. Quality strategy

- **Unit:** money maths, formatters, permission logic, QR payload parsers, form schemas.
- **Component:** Storybook stories for every state (loading / empty / error / restricted) in both locales and both themes; visual regression on the design-system layer.
- **End-to-end (Playwright, against MSW):** sign-in → onboarding; send money with approval; issue and freeze a card; place and cancel an order. Run on desktop and mobile viewports in `en` and `zh-Hans`.
- **Contract:** generated API types fail the build when the OpenAPI spec changes incompatibly.
- **CI gates:** type-check, lint, tests, bundle-size budget, missing-translation check, accessibility scan.

---

## 9. Open questions

These change frontend scope and should be settled before the phase noted.

1. **Wallet custody model** (before Phase 1): are wallets custodial/MPC through a partner and operated purely through our API, or embedded self-custody wallets with client-side signing? This plan assumes API-operated wallets with team approvals; client-side signing adds signing UX, recovery flows and a different security model. Privy's Aptos support also needs confirming if it is to provision wallets rather than only authenticate.
2. **Launch jurisdictions and currencies** (Phase 2): determines virtual-account detail formats and which QR standards to parse.
3. **Simplified vs. Traditional Chinese** (Phase 0): plan assumes Simplified first.
4. **Reporting currency** default and whether a business can change it (Phase 2).
5. **Trading scope at launch** (Phase 6): which asset classes are genuinely available per jurisdiction, and whether perps need a separate suitability check.
6. **Card programme** (Phase 4): virtual only or physical too; per-member or per-business cards; wallet tokenisation support.
7. **Brand:** name, accent colour, logo — needed to finalise tokens in Phase 0.
8. **Native apps:** is a PWA sufficient for year one, or is an app-store presence required?
