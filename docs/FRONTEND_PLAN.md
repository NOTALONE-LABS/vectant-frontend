# Vectant — Frontend Build Plan

Version 2, 13 Dec 2026. Replaces the first plan now that the design hand-off (`design/`, v0.2.0) exists. This is the working document for building the whole frontend: what is built, in what order, from which design source, and what "done" means for each piece.

**Reading guide.** Sections 1–4 are the foundations every feature depends on. Section 5 is the component inventory. Section 6 is every screen in the product. Section 7 is the API the frontend expects. Section 8 is the build order with acceptance criteria. Section 9 lists what is still undecided.

---

## 1. Sources of truth

| Source | Role |
|---|---|
| `design/tokens/tokens.json` → `tokens.css`, `tailwind.preset.js` | Every colour, size, radius, shadow and duration. Generated; never edited by hand, never bypassed with literal values |
| `design/docs/foundations.md`, `components.md`, `screens.md` | Rules, component specs and screen annotations |
| `design/screens/` prototype | Reference for layout, copy (English and Chinese) and behaviour. Rebuilt in React, not ported |
| `design/docs/open-questions.md` | Design deviations and founder decisions |
| This plan | Architecture, scope, order, acceptance |

The `design/` folder is merged into the app branch and stays in the repository. The app imports tokens and logo files directly from it, so a regenerated token file changes the app with no copy step.

### 1.1 Decisions absorbed from the design

These override the first plan where they differ.

- **Deep-cobalt sidebar** on desktop (`sidebar` token); content surfaces stay neutral. The Move money button on the rail is inverted (white with cobalt label).
- **Help centre and support chat** are new areas, reached from the top bar, workspace menu and More sheet — not main navigation. Chat is a non-modal floating panel on desktop that persists across pages.
- **Conversion rules:** cash ↔ cash and cash ↔ USDC allowed; crypto ↔ crypto allowed; cash ↔ ETH/APT hidden with a "convert to USDC first" hint. Implemented as one pure function shared by the flow and its tests.
- **Transfers between own accounts need no approval and no "confirm it's you" step.** Sends to others do.
- **Outgoing amounts are not red:** text colour with a true minus sign (U+2212). Incoming is green with a plus. Red is for failures and losses only.
- **Borrowed** is shown as a negative figure and is not a segment of the Home split bar.
- **Card details** live only inside the secure area, revealed for 30 seconds after confirmation, never held in client state afterwards. Card front is numberless.
- **Freeze card** is one tap with a toast, no confirmation dialog.
- **Hidden, not disabled** for anything role or jurisdiction forbids. Disabled means "form not complete yet" only.
- **Type:** Inter variable (numerals at weight 550, tabular) and Geist Mono for addresses, IBANs, references. No Chinese web fonts.
- **Icons:** Lucide at stroke 1.5; sizes 16 / 20 / 24.
- **Drafts persist:** closing a flow before confirming keeps the draft so reopening resumes it.

### 1.2 Design coverage and how gaps are handled

Design is ahead on some areas and not started on others. The build does not wait.

| Status | Areas | How it is built |
|---|---|---|
| **Designed** | Shell, Home, Accounts overview, Send, Transfer/Convert, Cards (list, detail, issue), Help, Chat | Built to match the prototype and annotations |
| **Specified in the brief, not drawn** | Sign-in, onboarding, account and wallet detail, Receive, Scan to pay, Add recipient, Payments, Earn, Borrow, Trade, Team, Settings, state patterns, phase-2 components | Built from the established patterns (shared flow panel, list rows, stat tiles, cards) and the brief's descriptions; each is marked **provisional** in a tracking list (`docs/design-review.md`) for design to review and adjust |

Because every component reads tokens and every screen is composed from the shared library, a later design pass changes look and layout without rewiring logic.

---

## 2. Stack

| Concern | Choice | Note |
|---|---|---|
| Framework | Next.js (App Router), React, TypeScript strict | Locale-prefixed routes, nested layouts, per-area code splitting |
| Styling | Tailwind CSS v4, loading the generated design preset through `@config` | Keeps the generated preset as the single mapping; utilities are named after tokens (`bg-surface`, `text-text-muted`, `rounded-lg`) |
| Primitives | Radix UI | Mapping per component in `design/docs/components.md` |
| Server state | TanStack Query | Query-key factory per feature; mutations carry idempotency keys |
| Client state | Zustand, small per-feature stores; URL for filters, tabs and open flow | Flow drafts in `sessionStorage`; UI preferences in `localStorage` |
| Forms | React Hook Form + Zod | Schemas shared with API parsing |
| i18n | `use-intl` (the core of next-intl) with our own locale routing, ICU messages | URL prefixes `/en` and `/zh` (`<html lang="zh-Hans">`); typed keys. Chosen over the full next-intl package to stay independent of framework internals |
| Auth | Privy SDK behind our own `AuthProvider` interface, with our own sign-in UI | A mock provider drives development and tests until Privy keys exist |
| API | Typed client generated from OpenAPI once the backend spec exists; hand-written typed client against the same shapes until then | All calls go through `lib/api`; no `fetch` in components |
| Mocking | MSW (browser and Node) with a seeded in-memory database | The app is fully usable with no backend |
| Money | `decimal.js` behind a `Money` type | No floating-point amounts anywhere |
| Chains | `viem` (Ethereum), `@aptos-labs/ts-sdk` (Aptos) behind a `ChainAdapter` | Lazy-loaded; used for address validation, formatting, explorer links |
| Charts | Hand-built SVG for Home bars, sparklines, donut, meters; TradingView Lightweight Charts for trading | Keeps the shell bundle small |
| QR | `BarcodeDetector` with a WASM fallback | Lazy-loaded with the scanner |
| Icons, fonts | `lucide-react`; `@fontsource-variable/inter`, `@fontsource-variable/geist-mono` | Self-hosted, no third-party font requests |
| Tests | Vitest + Testing Library, Playwright, Storybook | Section 8.10 |
| Tooling | npm, ESLint (with import-boundary rules), Prettier, TypeScript project checks, GitHub Actions | |

---

## 3. Architecture

### 3.1 Folder structure

```
design/                         Design hand-off (tokens, logos, docs, prototype)
messages/{en,zh}.json           One namespace per feature; split into files per feature when they grow
src/
├── app/[locale]/
│   ├── (public)/               sign-in, invite, legal
│   ├── (onboarding)/           verification wizard, status
│   └── (app)/                  authenticated shell + all product areas
├── features/
│   ├── shell/                  sidebar, top bar, tab bar, launcher, palette, notifications
│   ├── auth/  onboarding/  home/  accounts/  move/  payments/  cards/
│   ├── earn/  borrow/  trade/  team/  settings/  help/  chat/
│   │   └── components/ · hooks/ · api/ · model/ · (store.ts)
├── components/
│   ├── ui/                     Design-system primitives (Button, Dialog, Tabs …)
│   └── shared/                 Money-specific and composite (AmountInput, AccountPicker …)
├── lib/
│   ├── api/                    client, errors, query keys, idempotency
│   ├── auth/                   AuthProvider interface, Privy and mock implementations, step-up
│   ├── access/                 capabilities + permissions: can(), isAvailable(), <Gate>
│   ├── money/                  Money, asset registry, format, parse, conversion rules
│   ├── chains/                 ChainAdapter, ethereum, aptos
│   ├── i18n/                   routing, request config, formatters
│   └── utils/
├── mocks/                      MSW handlers, seed data, scenario switches
└── styles/globals.css          imports design tokens, Tailwind, base rules
```

Import rules, enforced by lint: `app` → `features` → `components`/`lib`. Features never import each other; shared needs move to `components/shared` or `lib`. `move` (the money-movement flows) is the one feature other features may *open* — through a typed `openFlow()` call, not by importing its components.

### 3.2 Routing

```
/[locale]/sign-in · /invite/[token] · /legal/[doc]
/[locale]/onboarding · /onboarding/status
/[locale]/home
/[locale]/accounts · /accounts/cash/[id] · /accounts/wallets/[id]
/[locale]/payments · /payments/recipients(/[id]) · /payments/batch(/[id])
                   · /payments/scheduled · /payments/approvals
/[locale]/transactions/[id]
/[locale]/cards · /cards/[id]
/[locale]/earn · /earn/[productId]
/[locale]/borrow · /borrow/[loanId]
/[locale]/trade · /trade/[market] · /trade/portfolio · /trade/orders
/[locale]/team/members · /team/roles · /team/policies · /team/audit
/[locale]/settings/{business,security,notifications,preferences}
/[locale]/help · /help/[topic] · /help/articles/[slug]
```

**Flows are overlays, not pages.** Send, Transfer, Convert, Receive, Scan, Add recipient, Issue card, Open account, New loan, Subscribe/redeem all render in one `FlowHost` mounted in the app shell. The open flow and its step live in the URL query (`?flow=send&step=amount`), so flows are deep-linkable, the browser Back button steps backwards, and the page underneath stays put. Desktop renders a 520 px centred panel; mobile a full-height sheet.

**Guards** (in the `(app)` layout): no session → sign-in; session but business not approved → onboarding or preview mode; route not permitted by capabilities or role → the *restricted* state, never a blank page.

### 3.3 Data layer

- **One client.** `lib/api/client.ts` adds locale, idempotency key (mutations), and handles 401 (session refresh, then sign-out) and step-up challenges (opens the "confirm it's you" sheet, then retries the original request).
- **Errors** are parsed into `ApiError { code, params, supportRef }`. Codes map to localised messages in `messages/*/errors.json`; unknown codes fall back to a generic message plus the support reference in mono.
- **Freshness.** Balances and activity: refetch on focus and after any mutation that touches them. Pending transactions: poll with back-off until terminal. Quotes: refetched before expiry; the UI cross-fades changed values. Market data: WebSocket through a `useSubscription` hook that batches updates per animation frame.
- **Optimistic updates** only where instantly reversible (freeze card, toggles, watchlist). Money movements are never optimistic.

### 3.4 Domain model (shared types)

| Type | Key fields |
|---|---|
| `Money` | `amount` (decimal string), `asset` |
| `Asset` | `code`, `kind` (fiat / stablecoin / crypto / security), `decimals`, `displayDecimals`, `chain?` |
| `CashAccount` | id, name, currency, jurisdiction, balance, details per rail, status |
| `Wallet` / `Holding` | id, name, chain, address; holdings with balance and reporting-currency value |
| `Recipient` / `PayoutMethod` | business or individual; bank details, wallet address, or Vectant handle |
| `Quote` | from, to, rate, fees, arrival, `expiresAt` |
| `Transaction` | id, `kind` (send, transfer, convert, card, deposit, yield, loan, trade, fee), amounts, parties, status, `timeline[]`, approvals, references |
| `ApprovalRequest` | subject, rule that triggered it, required and given approvals |
| `Card` | type, holder, last four, status, limits, controls, funding source |
| `YieldProduct` / `Position` | asset, rate and rate type, term, risk; deposited, earned |
| `Loan` | collateral, principal, interest, LTV, thresholds, health state |
| `Market` / `Order` / `TradePosition` | instrument, class, spot or perp, hours; order type, side, status; size, entry, P&L, margin |
| `Member` / `Role` / `Policy` | permissions matrix (area × view / initiate / approve / manage), personal limits, approval rules |
| `Capabilities` | enabled products, jurisdictions, currencies, chains, QR regions, limits |

One `Transaction` shape with a status timeline drives every activity list and the single transaction-detail page; partner-specific states are absorbed there without new UI.

### 3.5 Access control

`GET /me` returns the user, memberships, the active business's verification state, **capabilities** (what the business can use) and **permissions** (what this member can do).

- `isAvailable('qrPay')`, `can('payments.initiate')` and `<Gate>` are the only ways UI decides what to show.
- Navigation, launcher rows, action buttons and picker options are filtered through them; empty navigation groups lose their label.
- The server remains the enforcer. A refused request still renders the restricted state with the reason and next step.

### 3.6 Money and formatting

- Amounts cross the API as decimal strings; arithmetic goes through `Money` only.
- `formatMoney(money, { locale, style })` wraps `Intl.NumberFormat`: 2 decimals for fiat, USDC and APT, 4 for ETH (up to 8 while typing), 0 for JPY-like currencies; true minus sign; narrow currency symbols with a disambiguating prefix (`US$`, `HK$`, `S$`).
- Rates always quote the dearer unit first (`1 ETH = US$2,857.21`).
- `<Amount>` renders every value: tabular figures, optional muted decimals, sign and colour rules, accessible label with the full spoken amount.
- `canConvert(from, to)` encodes the conversion rules and returns the hint key when a destination is hidden.

### 3.7 Internationalisation

- Locales `en` and `zh-Hans`; URL prefix; first visit negotiated from the browser, then saved to the profile.
- `<html lang>` is set per locale so the token file's Chinese line-height and tracking rules apply.
- One message namespace per feature; ICU plurals and selects; no concatenated sentences. Chinese copy is written natively, starting from the copy already in the prototype.
- Dates, numbers and relative times through next-intl formatters; time zone shown wherever a cut-off matters.
- CI checks: both locales have identical key sets; a pseudo-locale run catches hard-coded strings.

### 3.8 Theme

Light, dark, system. Choice stored in `localStorage` and the profile; an inline script sets `data-theme` before first paint to avoid a flash. Charts and the trading chart read colours from CSS variables and re-read on theme change.

### 3.9 Authentication and step-up

- `AuthProvider` interface: `signInWithGoogle`, `signInWithPasskey`, `signInWithEmailCode`, `signOut`, `getSession`, `confirmIdentity(reason)`. Two implementations: Privy and mock.
- The session is a cookie set by the Vectant backend after exchanging the Privy token; nothing sensitive in web storage.
- **Confirm it's you** is one reusable sheet (passkey first, six-digit code as the alternative). It is invoked either directly by a flow or automatically when the API answers with a step-up challenge.
- Idle timeout with a warning dialog; sessions and devices list in Settings.

### 3.10 The flow framework

All multi-step flows share one implementation:

- `defineFlow({ id, steps, initialDraft, canEnter })` — each step declares its component, validation schema, and whether Back is allowed.
- `FlowHost` renders the adaptive panel or sheet, header (Back, title, Close), segmented stepper, the step transition (8 px slide and fade, reversed on Back), and the pinned primary button with safe-area padding.
- Drafts are kept per flow in a store backed by `sessionStorage`; reopening resumes. Secrets (codes, card data) are never part of a draft.
- Shared steps: account picker, destination picker, linked amount inputs with quote, review, confirm-identity, result (sent / sent for approval / failed with support reference and "Try again").
- Focus moves into the panel on open, is trapped, and returns to the trigger on close; Escape closes.

### 3.11 Mock backend

MSW handlers over a seeded in-memory database reproduce the prototype's sample business (accounts, wallets, recipients, cards, activity) plus data for undrawn areas. A developer-only panel switches **scenarios**: role (owner, finance, cardholder, viewer), verification state, empty business, payment failure, approval required, slow network, market closed. The same scenarios drive Storybook and Playwright.

---

## 4. Cross-cutting behaviour

- **Four states everywhere.** Each data view has loading (skeleton matching the final layout), empty (one sentence and one action, with the points-and-vectors illustration), error (what happened, retry, support reference) and restricted (why, and the next step). Provided by a `<QueryBoundary>` wrapper so no screen hand-rolls them.
- **Responsive.** Breakpoints 640 / 768 / 1024 / 1280. Sidebar 248 px (64 collapsed, always collapsed on tablet); top bar 56; mobile tab bar 64 plus safe area; content max width 1200; forms 640. Tables become list rows under 768.
- **Accessibility (WCAG 2.2 AA).** Radix for focus management and keyboard behaviour; `focus-visible` rings from tokens; 44 px touch targets on mobile; colour never the only signal; reduced-motion honoured through the duration tokens; automated axe checks in CI plus a manual keyboard pass per milestone.
- **Security.** Strict CSP; card and identity capture in partner iframes; idempotency keys on every mutation; address checksum and network checks; first-use confirmation for new recipients; card numbers masked in chat before sending; no third-party scripts on authenticated pages beyond a vetted list.
- **Performance budgets.** Shell JavaScript ≤ 180 kB gzipped; LCP < 2.0 s and INP < 200 ms on a mid-range phone for Home and Accounts. Trade, charts, QR scanner and chain SDKs load on demand. Long lists virtualised.
- **Observability.** Error and performance monitoring with amounts, addresses and names scrubbed; product analytics on flow-step events only.

---

## 5. Component inventory

"Spec" says whether design has drawn it (**D**) or it is built provisionally from the brief (**P**).

### 5.1 Primitives — `components/ui`

| Component | Radix | Spec | Notes |
|---|---|---|---|
| Button, IconButton, Link | Slot | D | primary / secondary / ghost / destructive; 32 / 40 / 48; loading keeps width |
| TextField, Textarea | Label | D | 44 high; hint and error; mono grouping for structured values |
| Select, Combobox | Select, Popover | P | |
| Checkbox, RadioGroup, RadioCard, Switch, Slider | same names | Switch D, RadioCard D, rest P | |
| DatePicker, FileUpload, OneTimeCode, SearchField | Popover | P | OneTimeCode is used in confirm-identity (drawn there) |
| Dialog (adaptive: modal ↔ bottom sheet), Drawer | Dialog | D | sheet drag-to-dismiss; 24 px radius |
| Popover, Tooltip, DropdownMenu, Accordion | same names | Menu D, Accordion D, rest P | |
| Tabs | Tabs | D | sliding underline; horizontal scroll on mobile |
| Toast, Banner, Alert | Toast | D | inverted toast; info / warning / negative alerts |
| Card, StatTile, ListRow, Table | — | D (Table P) | Table renders ListRow under 768 |
| Chip (status), Badge, Avatar, AvatarGroup | — | D | status → variant and icon map |
| Stepper, Progress, Meter, Skeleton, Spinner, LoadingMark | Progress | D | LoadingMark is the looping three bars |
| Timeline, Breadcrumbs, Pagination | — | Timeline D, rest P | |
| EmptyState, ErrorState, RestrictedState | — | P | illustration style is specified |

### 5.2 Shared, money-specific — `components/shared`

| Component | Spec | Notes |
|---|---|---|
| Amount, Delta | D | sign, colour and size rules; step-down for seven figures on mobile |
| AmountInput, LinkedAmountInputs | D | locale grouping while typing; over-balance state; `inputmode="decimal"` |
| AssetIcon, CurrencyFlag, ChainMark | D (placeholder art) | flag always paired with the code |
| AccountPicker, RecipientPicker, AssetPicker | D in flows | radio lists, grouped |
| QuoteSummary, ExpiryBar | D | cross-fade on refresh; warning in last 5 s |
| AddressDisplay, CopyButton, MonoValue | D | middle truncation, network tag, copy toast |
| PayCard (card face) | D | physical / virtual / frozen |
| SpendMeter, HealthMeter, SplitBar | D | meaning carried by chip and text |
| TransactionRow, TransactionTimeline, ApprovalNotice | D | one row component for all activity lists |
| ConfirmIdentity, SuccessMark, FlowResult | D | |
| Charts: BarPair, Sparkline, Donut, LineArea; TradingChart | BarPair D, rest P | read colours from tokens |
| PermissionMatrix, RuleBuilder | P | Team |
| QueryBoundary, Gate, Page, PageHeader, Section | — | structure helpers |

Every component gets Storybook stories for each state, in both themes and both locales.

---

## 6. Screen inventory

For each screen: what it shows, what it needs, and its special rules. Spec column as above.

### 6.1 Public and onboarding

| Screen | Spec | Content and rules |
|---|---|---|
| Sign in | P | Brand panel (`brand` surface) beside the form on desktop; Google, passkey, email code; language switch; our own UI over the Privy SDK |
| Email code, passkey prompt, errors | P | OneTimeCode; resend timer; clear failure messages |
| Accept invite | P | Business name, inviter, role; sign in or create; personal verification only when the role needs it |
| Verification wizard | P | Steps: business details → owners and directors → documents → identity checks (partner SDK embedded) → products → review. Named stepper on desktop; autosave per field group; resume on any device; per-step validation with Zod |
| Verification status | P | In review · action required (itemised, each item links to its step) · approved · rejected |
| Preview mode | P | The real app, read-only, with a banner and the setup checklist; money actions explain what is pending |

### 6.2 Shell

| Piece | Spec | Rules |
|---|---|---|
| Sidebar | D | Cobalt rail; groups Banking and Capital; inverted Move money button; collapse remembered per user; tooltips when collapsed; approvals badge on Payments |
| Top bar | D | Expand button when collapsed; search trigger; help; notifications |
| Mobile top bar and tab bar | D | Business switcher truncates at the end; raised centre Move money; More sheet |
| Workspace menu | D | Switch business, Team, Settings, language, theme, help, sign out |
| Move money launcher | D | Five rows, filtered by access; Scan on desktop → phone hand-off |
| Business switcher | P | List of memberships with verification state |
| Command palette | P | Pages, accounts, recipients, transactions, actions; keyboard-first; recent items |
| Notifications panel | P | Grouped by day; unread state; each opens its subject |

### 6.3 Home

| Block | Spec | Rules |
|---|---|---|
| Total balance + split | D | Only `numeric-xl` on the page; delta for the month; Cash, Crypto, Invested tiles with proportional bar; Borrowed negative and outside the bar |
| Money in and out | D | 30 days / 90 days / 12 months; paired bars (`chart-1`, `chart-7`); value on hover and focus |
| Needs attention | D | ≤ 5 rows; severity by icon colour plus wording; card removed when empty |
| Recent activity | D | 6 rows; account column on desktop only; chip only when not completed; See all → Payments |
| First run | P | Setup checklist: fund an account, invite a teammate, issue a card |

Layout: two columns from 1280, single column below, in the documented order.

### 6.4 Accounts

| Screen | Spec | Rules |
|---|---|---|
| Overview | D | Cash accounts and Crypto wallets groups with totals; auto-fill grid (min 260); dashed "open / create" tile; zero balances shown |
| Cash account detail | P | Balance; details per rail with copy and share (PDF / link); activity; statements by month |
| Wallet detail | P | Holdings; deposit address with QR and network warning; activity with explorer links |
| Open account / create wallet (flow) | P | Only eligible currencies, jurisdictions and chains; provisioning time; pending state on the overview tile |

### 6.5 Move money

| Flow | Spec | Rules |
|---|---|---|
| Send | D | From and to (Recipients / My accounts / Wallet address) → linked amounts with quote → review (sentence first; approval notice; irreversible warning for crypto) → confirm identity → result (sent / for approval / failed) |
| Send to wallet address | P | Address validation per chain; network selector; first-use confirmation; irreversibility alert |
| Transfer and Convert | D | Three steps; conversion rules with hint; zero holdings omitted from From; price-moves alert for ETH/APT; "price held" vs "rate held"; no approval, no identity step; result with both new balances and Make another |
| Receive | P | Pick account or wallet → details or address with QR; optional payment-request link |
| Scan to pay | P | Mobile camera with framing guide and torch; permission-denied and unsupported-code states; merchant confirmation → review. Desktop: hand-off QR |
| Add recipient | P | Business or individual; bank details by jurisdiction or wallet address; duplicate detection |

### 6.6 Payments

| Screen | Spec | Rules |
|---|---|---|
| Activity | P | Filters (type, account, status, date, amount) in the URL; search; export; table → rows on mobile; infinite scroll, virtualised |
| Transaction detail | P | Universal: amount, parties, timeline, fees, references in mono, approvals, receipt download, "Get help with this payment" (opens chat with context) |
| Recipients, recipient detail | P | Payout methods; history with this recipient; Send shortcut |
| Batch payout | P | CSV upload or pick recipients → validation table with inline fixes → totals by currency → review → one approval for the batch; per-row results |
| Scheduled and recurring | P | List, create (reuses Send with a schedule step), pause, cancel |
| Approvals | P | Waiting for me / requested by me; full context; approve or reject with identity confirmation |

### 6.7 Cards

| Screen | Spec | Rules |
|---|---|---|
| List | D | Summary row; tabs All / Active / Frozen with counts; tiles with face, holder, spend meter (amber chip from 90%) |
| Detail | D | Two columns from 1024; freeze one tap; secure area with 30-second reveal after identity confirmation; limits; usage controls with policy-locked reasons; payments with Declined chip and reason |
| Issue a card (flow) | D | Holder → type (physical reveals delivery address) → funding → limits → result with the new face |
| Edit limits, replace card, add to phone wallet | P | |

### 6.8 Earn

| Screen | Spec | Rules |
|---|---|---|
| Products | P | Cards: asset, indicative rate labelled variable or fixed, term, risk level, provider |
| Product detail | P | How the yield is generated; rate history; fees; withdrawal terms; risk note; Deposit |
| Deposit / redeem (flows) | P | Shared flow steps; lock-up and notice periods stated in review |
| My positions | P | Deposited, earned so far, next payout, Redeem |

### 6.9 Borrow

| Screen | Spec | Rules |
|---|---|---|
| Overview | P | Available credit from eligible collateral; active loans with health chips |
| New loan (flow) | P | Collateral → amount with LTV slider and live HealthMeter → terms → review → identity |
| Loan detail | P | Outstanding, interest, HealthMeter with liquidation point, add collateral, repay, history |
| Warnings | P | Caution and at-risk states surface on Home and notifications |

### 6.10 Trade

| Screen | Spec | Rules |
|---|---|---|
| Markets | P | Tabs Crypto / Stocks / Bonds / Commodities; Spot / Perps filter; search; watchlist; sparkline and change |
| Simple view | P | Chart; Buy / Sell with amount; review; result. As easy as Convert |
| Pro view | P | Desktop: resizable panels (chart, order book, trades, ticket, positions and orders). Mobile: tabs with sticky Buy / Sell bar. Order types market / limit / stop; leverage and margin mode for perps |
| Portfolio, Orders | P | Holdings, P&L, margin usage, funding; open orders and history; cancel |
| Gates | P | Market-closed state; first-time perps risk acknowledgement |

### 6.11 Team

| Screen | Spec | Rules |
|---|---|---|
| Members, invite, member detail | P | Role, personal limits, cards held, suspend / remove |
| Roles | P | Presets and custom roles with PermissionMatrix |
| Approval policies | P | RuleBuilder producing readable sentences |
| Audit log | P | Filterable, exportable table |

### 6.12 Settings, Help, Chat

| Screen | Spec | Rules |
|---|---|---|
| Business profile, security, notifications, preferences | P | Passkeys, two-step, sessions; language, reporting currency, time zone, theme |
| Help centre | D | Search with live results; topic grid; FAQ accordion; side column with Chat, email, guides, status |
| Help topic and article | P (template described) | Reading width 640; "Was this helpful?" |
| Support chat | D | Floating 384 px panel on desktop, sheet on mobile; speaker always labelled; suggestion chips; pinned context card; safety line; card-number masking |

---

## 7. API surface the frontend expects

The mock backend implements this; the real API should converge on it (or the generated client adapts).

| Group | Endpoints |
|---|---|
| Session | `GET /me` · `POST /session` · `DELETE /session` · `POST /step-up` |
| Onboarding | `GET/PATCH /onboarding` · `POST /onboarding/documents` · `POST /onboarding/submit` |
| Accounts | `GET /accounts` · `GET /accounts/{id}` · `POST /accounts` · `GET /accounts/{id}/statements` |
| Wallets | `GET /wallets` · `GET /wallets/{id}` · `POST /wallets` |
| Balances | `GET /balances/summary` · `GET /cashflow?period=` |
| Quotes | `POST /quotes` |
| Movements | `POST /payments` · `POST /transfers` · `POST /payments/batch` · `POST /payments/scheduled` |
| Transactions | `GET /transactions` (filters, cursor) · `GET /transactions/{id}` |
| Recipients | `GET/POST /recipients` · `GET/PATCH/DELETE /recipients/{id}` |
| Approvals | `GET /approvals` · `POST /approvals/{id}/approve` · `/reject` |
| QR | `POST /qr/parse` |
| Cards | `GET/POST /cards` · `GET/PATCH /cards/{id}` · `POST /cards/{id}/freeze` · `/unfreeze` · `POST /cards/{id}/reveal-token` |
| Earn | `GET /earn/products` · `GET /earn/positions` · `POST /earn/deposits` · `POST /earn/redemptions` |
| Borrow | `GET /loans` · `POST /loans/quote` · `POST /loans` · `POST /loans/{id}/repay` · `/collateral` |
| Trade | `GET /markets` · `GET /markets/{id}` · `POST /orders` · `DELETE /orders/{id}` · `GET /orders` · `GET /positions` · `WS /stream` |
| Team | `GET/POST /members` · `PATCH/DELETE /members/{id}` · `GET/POST /roles` · `GET/PUT /policies` · `GET /audit` |
| Other | `GET /notifications` · `GET /search?q=` · `GET /help/*` · chat transport (WebSocket) |

Conventions: decimal-string amounts; cursor pagination; `Idempotency-Key` on mutations; errors as `{ code, params, supportRef }`; step-up as `403` with a challenge the client can satisfy and retry.

---

## 8. Build order

Each milestone ends with a working, demoable app against the mock backend, in both languages and both themes, on desktop and mobile widths. "Accept" lists what must be true to call it done.

### M0 — Foundation
- Merge `design/`; scaffold Next.js, TypeScript strict, Tailwind with the design preset, fonts, lint and format, CI.
- Locale routing with `en` and `zh-Hans`; theme switching without flash.
- `lib/money`, `lib/access`, `lib/api` skeletons; MSW with the seed business; scenario panel.
- First primitives: Button, IconButton, Card, Chip, Badge, Avatar, Tooltip, DropdownMenu, adaptive Dialog, Toast, Skeleton, Amount.
- **Accept:** `/en/home` and `/zh/home` render inside the real shell; utilities resolve to token variables only; CI green.

### M1 — App shell
- Sidebar (expanded, collapsed, tablet rail), top bar, mobile top bar and tab bar, More sheet, workspace menu, Move money launcher, access-filtered navigation, approvals badge.
- `FlowHost` and the flow framework with a stub flow.
- **Accept:** matches the prototype at 1440, 900 and 390 in both themes; keyboard-only navigation works; hidden items disappear when the scenario role changes.

### M2 — Home and Accounts overview
- Balance and split, money in and out chart, needs attention, recent activity; `QueryBoundary` states.
- Accounts overview with both groups and create tiles.
- **Accept:** matches the prototype; all four states visible through scenarios; Chinese layout holds.

### M3 — Move money, designed flows
- AmountInput, LinkedAmountInputs, QuoteSummary with expiry, pickers, ConfirmIdentity, FlowResult, SuccessMark.
- Send (recipient and own-account destinations), Transfer, Convert with conversion rules; drafts; approval path; failure path.
- **Accept:** every path in `screens.md` reproducible; `canConvert` fully unit-tested; Playwright covers send → approval and convert.

### M4 — Cards
- List, detail, freeze, secure reveal with timer, limits, controls, payments; Issue a card flow; PayCard.
- **Accept:** matches the prototype in both themes; revealed details leave memory when hidden.

### M5 — Help and Chat
- Help centre with search and accordion; article template; chat panel with scripted mock transport, context cards and masking.
- **Accept:** chat persists across navigation on desktop; opens with context from a failed payment.

### M6 — Sign-in and onboarding *(provisional design)*
- Sign-in over the mock `AuthProvider`, then Privy; invite acceptance; verification wizard; status pages; preview mode; route guards.
- **Accept:** a new user can go from sign-in to a gated app; wizard resumes after reload at the same step.

### M7 — Accounts depth and remaining Move money *(provisional)*
- Cash account detail, wallet detail, open account / create wallet; Receive; Add recipient; Send to wallet address; Scan to pay with phone hand-off.
- **Accept:** scanner works on iOS Safari and Android Chrome; address validation for both chains.

### M8 — Payments *(provisional)*
- Activity with filters and export; transaction detail; recipients; approvals queue; batch payouts; scheduled and recurring; notifications panel; command palette; business switcher.
- **Accept:** an approval requested in M3 can be approved from the queue under another role scenario.

### M9 — Team and Settings *(provisional)*
- Members, invites, roles with PermissionMatrix, policies with RuleBuilder, audit log; all settings pages.
- **Accept:** changing a role in the mock changes what that member sees without reload.

### M10 — Earn and Borrow *(provisional)*
- Products, detail, deposit and redeem, positions; borrow overview, new loan with HealthMeter, loan detail, warnings on Home.
- **Accept:** rates always carry their type and risk note; health states reachable through scenarios.

### M11 — Trade *(provisional)*
- Markets, simple view, pro view, portfolio, orders; streaming mock; market-hours and perps gates.
- **Accept:** pro view stays responsive under a 20-updates-per-second mock stream on a mid-range phone.

### M12 — Hardening and launch readiness
- Real API integration area by area (swap mock for generated client), Privy production configuration, PWA install and offline shell, CSP, performance pass against budgets, accessibility audit, translation review by a native speaker, error monitoring, design-review fixes from `docs/design-review.md`.

M0–M5 follow the finished design and can proceed without waiting. M6–M11 are built provisionally and can be reordered to follow design's own roadmap (sign-in and onboarding next, then the P2 areas) or business priority.

### 8.10 Quality gates (every milestone)

- **Unit:** money maths and formatting, conversion rules, access logic, parsers, schemas.
- **Component:** stories for every state × theme × locale; visual regression on `components/ui` and `components/shared`.
- **End-to-end:** Playwright on desktop and mobile viewports in both locales, against MSW scenarios.
- **CI:** type-check, lint with import boundaries, tests, bundle budget, translation key parity, axe scan.

---

## 9. Open questions

**Answered**
1. **Wallet custody — non-custodial.** Embedded wallets (keys stay with the user), one Ethereum and one Aptos wallet created automatically during onboarding; users can add more. Money leaving a wallet goes through a "Sign with your wallet" step instead of "Confirm it's you"; approvals still come first. Backups are made from Settings → Security and the wallet page. See `docs/API_PROPOSAL.md` §3.
2. **Privy — credentials to follow.** All sign-in calls go through `src/features/auth/provider.ts`, the one place the Privy SDK plugs in; a mock stands in until then.
3. **Launch currencies:** USD, HKD, SGD, EUR, GBP, AED, JPY, PHP, NGN, KES, GHS, THB, MYR, IDR, VND. Formats in `src/lib/money/assets.ts`; the account catalogue with each country's rails in `src/mocks/db/account-products.ts`. The jurisdiction for each currency still needs confirming with the banking partner.
4. **API contract — proposed** to the backend team in `docs/API_PROPOSAL.md`.

**Can wait**
5. Scan-to-pay countries and QR standards (M7).
6. ETH/APT → cash in one step or two (design question 7; one extra quote line if changed).
7. Chat: assistant first with hand-over, or staff only; real support hours (M5 uses the designed assistant-first model).
8. Card scheme and issuer; numberless card approval; phone-wallet support (M4 uses placeholders).
9. Reporting currency: USD default or chosen at onboarding.
10. Trading scope per jurisdiction at launch; perps suitability checks (M11).
11. Hosting and environments (affects CSP, PWA and CI deployment steps).
