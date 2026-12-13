# Vectant — Design Brief

You are designing the complete UI and brand identity for **Vectant**, a neobank for businesses. This brief is self-contained: it tells you what the product is, what to design, the constraints, and exactly what to hand back so engineering can build it without guessing.

You have creative ownership of the **logo, colour palette, typography and overall visual language**. The structure (navigation, screens, flows) below is decided; propose improvements if you see them, but call them out explicitly rather than silently changing them.

---

## 1. The product

Vectant is a single web app, used on desktop and mobile, where a verified business can:

1. Hold crypto in wallets (Ethereum and Aptos)
2. Get named virtual bank accounts in several jurisdictions and currencies
3. Move money between its own accounts
4. Pay other businesses and individuals (employees, contractors, suppliers)
5. Issue and use prepaid crypto-funded cards
6. Earn yield on idle balances
7. Borrow against its assets
8. Pay by scanning a QR code in supported countries
9. Add team members with different access levels and approval rules
10. Trade spot and perpetuals across crypto, stocks, bonds and commodities

**Users:** founders, finance leads, operations staff, traders and ordinary cardholders at small-to-mid-size, internationally active companies. Many are crypto-native; many are not. The finance lead must feel as at home as the founder.

**Languages at launch:** English and Simplified Chinese. Every screen must work in both.

---

## 2. Design goals

The founder's words: *future-looking, simple navigation, less cluttered, very intuitive, very clean UI.*

Translate that as:

- **Calm, confident, precise.** It handles a company's money. It should feel like a well-made instrument, not a casino and not a legacy bank portal.
- **Future-looking without being sci-fi.** No neon-on-black crypto clichés, no glassmorphism for its own sake, no gradients doing the work that hierarchy should do. Modernity comes from typography, spacing, motion and restraint.
- **One primary action per screen.** Everything else is secondary or tucked away.
- **Numbers are the heroes.** Balances and amounts are the largest, clearest elements. Use tabular figures wherever numbers align.
- **Colour means something.** A near-neutral interface with one brand accent. Green/red/amber are reserved for positive/negative/warning and never used decoratively.
- **Dense only where chosen.** The Trade "pro" view is the single place that may be information-dense.
- **Mobile is first-class.** Not a shrunken desktop: bottom navigation, bottom sheets, thumb-reach primary buttons.

Reference points for the *level of polish and restraint* (not for copying): Mercury, Linear, Stripe Dashboard, Wise Business, Revolut Business, Arc browser.

---

## 3. Brand identity — yours to define

Deliver a small but complete identity.

### 3.1 Name and meaning
The name is **Vectant** — it evokes *vector*: direction, movement, magnitude. Money that moves with intent. Use this as a starting point, not a cage.

### 3.2 Logo
- A **symbol** (works alone at 16 px as a favicon and as an app icon) and a **wordmark**, plus horizontal lock-up.
- Must work in one colour, on light and on dark.
- Simple geometry; no literal coins, chains, shields or bank columns.
- Provide: symbol, wordmark, lock-up, app icon (rounded-square, with safe area), favicon — all as SVG.
- Show 2–3 distinct directions first with a short rationale, then recommend one and carry it through the rest of the work.

### 3.3 Colour
- One **accent** colour with a full tonal scale (50–950).
- A **neutral** scale (50–950), slightly tinted to harmonise with the accent.
- Semantic colours: **positive, negative, warning, info** — each with foreground, subtle background and border variants.
- A categorical palette of **6–8 colours for charts**, distinguishable for colour-blind users and in both themes.
- **Light and dark themes** are both required from day one, as equals.
- All text/background pairs must meet WCAG 2.2 AA contrast (4.5:1 body, 3:1 large text and UI elements).

### 3.4 Typography
- One Latin typeface family for UI (free/open licence preferred — e.g. Inter, Geist, or a justified alternative). An optional second face for display/numerals if it earns its place.
- Must have **tabular numerals**.
- Chinese renders with system fonts (PingFang SC, Noto Sans SC, Microsoft YaHei) — choose Latin faces and weights that sit well next to them, and specify line-height adjustments for Chinese.
- Define a type scale: display, heading 1–3, body, body-small, caption, and a **numeric display** style for balances.

### 3.5 Other foundations
- Spacing on a 4 px grid; radius scale; elevation/shadow scale (keep it shallow); border treatment.
- **Iconography:** pick one open-source outline set (e.g. Lucide, Phosphor) and state stroke weight and sizes. Design custom icons only where the set lacks one.
- **Motion:** principles and durations (aim 150–250 ms, functional not decorative); describe key transitions (sheet open, step change, success).
- **Illustration / empty states:** a restrained style — simple line or geometric compositions using the accent. No stock-style characters.
- **Voice (microcopy):** plain, direct, human. "Send money", not "Initiate transfer". Provide a short do/don't list.

---

## 4. Navigation (decided)

Ten features are organised into a few destinations.

| Area | What lives there |
|---|---|
| **Home** | Total balance, money in/out, things needing attention, recent activity |
| **Accounts** | Virtual bank accounts *and* crypto wallets, side by side |
| **Payments** | Activity, recipients, batch payouts, scheduled payments, approvals |
| **Cards** | Cards, limits and controls, card spending |
| **Earn** | Yield products and positions |
| **Borrow** | Loans against assets, collateral health |
| **Trade** | Markets, simple and pro trading, portfolio, orders |
| **Team** | Members, roles, approval policies, audit log |
| **Settings** | Business profile, security, notifications, language, theme |

**Desktop (≥ 1024 px):** slim left sidebar, collapsible to icons.
- Top: logo and a prominent **Move money** button.
- Group "Banking": Home, Accounts, Payments, Cards.
- Group "Capital": Earn, Borrow, Trade.
- Bottom: workspace menu (business name and switcher, Team, Settings, language, theme, sign out).
- A top bar with search / command palette (`⌘K`) and notifications.

**Mobile (< 768 px):** bottom tab bar with five slots — Home · Accounts · **Move money** (emphasised centre button) · Cards · More. *More* opens a sheet listing Payments, Earn, Borrow, Trade, Team, Settings. Top bar: business switcher, search, notifications.

**Tablet (768–1023 px):** icon-only sidebar.

**Move money** is the single entry point for moving funds. Pressing it offers: **Send · Transfer between my accounts · Convert · Receive · Scan to pay**.

Items the business or the user's role cannot use are **hidden**, not greyed out.

---

## 5. Screens to design

Design each screen for **desktop (1440 wide)** and **mobile (390 wide)**. Priority tiers: **P1** = design fully, in both themes; **P2** = design fully in light, show dark for one representative screen per area; **P3** = key screen only, others can follow the established patterns.

### 5.1 Sign-in and onboarding — P1
- **Sign in:** Continue with Google, passkey, email code. Minimal, brand-forward. Language switch visible.
- **Two-step verification prompt** (passkey or authenticator code) — also reused as a "confirm it's you" sheet before sensitive actions.
- **Business verification wizard** (multi-step, autosaving, resumable): business details → owners and directors → document upload → identity check for principals → choose products → review and submit. Show the stepper, one typical form step, the document-upload step and the review step.
- **Verification status:** in review · action required (specific list of what's missing) · approved · rejected.
- **Preview mode:** the real app while verification is pending — read-only with a setup checklist.
- **Accept team invite.**

### 5.2 App shell — P1
Sidebar (expanded and collapsed), top bar, mobile tab bar, More sheet, workspace menu, business switcher, command palette, notifications panel, Move-money launcher.

### 5.3 Home — P1
- Total balance in the reporting currency, split into Cash · Crypto · Invested · Borrowed.
- Money in vs. money out for a selectable period (simple chart).
- **Needs attention:** approvals waiting for me, failed payments, loan health warnings, verification requests.
- Recent activity across everything.
- First-run version with a setup checklist (fund an account, invite a teammate, issue a card).

### 5.4 Accounts — P1
- **Overview:** two groups — *Cash accounts* (currency, jurisdiction flag, account name, balance) and *Crypto wallets* (chain, balance, value).
- **Virtual account detail:** balance, account details for local rails (e.g. IBAN, or routing and account number) with copy and share, activity list, statements.
- **Wallet detail:** asset list with values, deposit address with QR and a clear network warning, activity.
- **Open a new account / create a wallet:** choose currency and jurisdiction, or chain.

### 5.5 Move money — P1 (the most important flow)
One shared four-step pattern. Desktop: focused centred panel over the current page. Mobile: full-height sheet.

1. **From and to** — pick source account; pick destination (my account, saved recipient, new recipient by bank details, wallet address, or another Vectant business).
2. **Amount** — large amount input, enter in either currency, live quote showing exchange rate, fee, arrival estimate, and a quiet quote-expiry indicator.
3. **Review** — plain-language summary; who must approve, if anyone; a clear warning when the payment is irreversible (crypto sends).
4. **Confirm and result** — "confirm it's you" step, then success screen with a progress timeline. Also design: *sent for approval* and *failed* results.

Variants to show:
- **Transfer / Convert** between own accounts.
- **Receive:** account details or deposit address, optional payment-request link.
- **Scan to pay:** camera scanner with framing guide, detected-merchant confirmation, then the review step. Desktop shows a "continue on your phone" hand-off.
- **Add recipient:** business or individual; bank details or wallet address; first-time-address confirmation.

### 5.6 Payments — P2
- **Activity:** filterable list (table on desktop, cards on mobile) with status chips.
- **Transaction detail:** used for every kind of transaction — amount, parties, status timeline, fees, reference, approvals, download receipt.
- **Recipients:** list and detail.
- **Batch payout:** upload CSV or pick recipients → validation table with inline errors → totals by currency → review.
- **Scheduled and recurring:** list and create.
- **Approvals queue:** requests waiting for me, with approve/reject and full context.

### 5.7 Cards — P2
- **Card list:** visual card tiles (design the card face — virtual and physical), holder, last four digits, status, spend vs. limit.
- **Issue a card:** holder → type → funding source → limits.
- **Card detail:** freeze, reveal details (shown inside a clearly bounded secure area), add to phone wallet, limits and merchant controls, transactions.

### 5.8 Earn — P2
- **Product list:** cards showing asset, indicative rate (labelled variable or fixed), term, risk level.
- **Product detail:** how yield is generated, rate history chart, fees, withdrawal terms, deposit action.
- **My positions:** deposited, earned so far, redeem.

Rates must never look like guarantees; leave room for a risk note.

### 5.9 Borrow — P2
- **Overview:** available credit, active loans.
- **New loan:** choose collateral → amount with a loan-to-value slider and live health indicator → terms → review.
- **Loan detail:** outstanding, interest, a **health meter** showing distance to liquidation, add collateral and repay actions.
- Warning states: healthy · caution · at risk.

### 5.10 Trade — P2
- **Markets:** searchable list; tabs for Crypto · Stocks · Bonds · Commodities; Spot/Perps filter; watchlist.
- **Simple view (default):** price chart, Buy/Sell with amount, review. Should feel as easy as Convert.
- **Pro view (opt-in):** chart, order book, recent trades, order ticket (market/limit/stop; leverage and margin mode for perps), positions and open orders. Desktop: multi-panel. Mobile: tabbed panels with a sticky Buy/Sell bar.
- **Portfolio:** holdings, profit and loss, margin usage.
- **Orders:** open and history.
- Market-closed state for stocks and bonds; first-time risk acknowledgement for perps.

### 5.11 Team — P2
- **Members:** list, invite, member detail with role and personal limits.
- **Roles:** presets (Owner, Admin, Finance, Trader, Cardholder, Viewer) and a custom-role **permission matrix** (areas × view / initiate / approve / manage).
- **Approval policies:** readable rule builder, e.g. "Payments above 10,000 USD need 2 approvals from Finance".
- **Audit log:** filterable table.

### 5.12 Settings — P3
Business profile, security (passkeys, two-step, active sessions), notifications, preferences (language, reporting currency, time zone, theme).

### 5.13 States — P1 (design once, as patterns)
For lists, detail pages and dashboards show:
- **Loading** — skeletons matching the final layout.
- **Empty** — explains the feature and offers the first action.
- **Error** — what happened, retry, support reference.
- **Restricted** — why it's unavailable (role, country, verification pending) and the next step.

Also: toasts, inline form errors, destructive confirmation, session-timeout warning, offline banner.

---

## 6. Component library to deliver

Design every component with all states (default, hover, focus-visible, active, disabled, loading, error) in both themes.

- **Actions:** Button (primary, secondary, ghost, destructive; 3 sizes), icon button, link.
- **Inputs:** text, select, combobox, checkbox, radio, switch, slider, date picker, file upload, one-time-code input, search.
- **Money-specific:** Amount input (with currency selector), Amount display (sizes; positive/negative), Asset icon and Currency flag, Account picker, Recipient picker, Quote summary (rate, fee, arrival), Address display (truncated with copy, with network tag).
- **Navigation:** sidebar item, tab bar, tabs, breadcrumbs, stepper, pagination, command palette.
- **Containers:** card, adaptive dialog (modal on desktop, bottom sheet on mobile), drawer, popover, tooltip, accordion.
- **Data:** table (becomes a card list on mobile), list row, stat tile, status chip, badge, avatar, timeline, health meter, progress, empty state, skeleton.
- **Feedback:** toast, banner, inline alert.
- **Charts:** line/area, bar, donut, sparkline, candlestick — with axis, tooltip and legend styling.

---

## 7. Constraints

**Responsive.** Breakpoints at 640 / 768 / 1024 / 1280. Content has a comfortable max width on large screens. Respect mobile safe areas. Touch targets at least 44 × 44 px.

**Bilingual.**
- Show every P1 screen in **English and Simplified Chinese**.
- Layouts must tolerate text 40 % longer or shorter. No fixed-width labels, no text inside images, no meaning carried by letter-case or italics (neither exists in Chinese).
- Currency amounts, dates and numbers are locale-formatted — use realistic examples (e.g. `US$12,480.00`, `HK$97,344.00`, `0.8421 ETH`, `1,250.00 APT`).

**Accessibility.** WCAG 2.2 AA. Visible focus rings. Colour is never the only signal (pair with icon or text — especially for gains/losses and statuses). Respect reduced-motion.

**Realistic content.** Use plausible business names, people, amounts and dates. No lorem ipsum. Include awkward cases: a very long business name, a seven-figure balance, a zero balance, a failed payment.

**Build-friendly.** The app will be built with React, Tailwind CSS and Radix UI primitives. Prefer patterns those support natively; avoid effects that need heavy custom rendering.

---

## 8. What to hand back

Engineering will build directly from your output, so structure matters as much as looks.

1. **Brand sheet** — logo directions and final choice, colour, type, iconography, motion, illustration style, voice.
2. **Logo assets** — SVG: symbol, wordmark, lock-up, app icon, favicon; light and dark variants.
3. **Design tokens** — a single machine-readable block (CSS custom properties or JSON) with semantic names, for light and dark:
   - colour: `background`, `surface`, `surface-raised`, `border`, `text`, `text-muted`, `accent`, `accent-foreground`, `positive`, `negative`, `warning`, `info` (plus subtle variants), and `chart-1…8`
   - type: families, sizes, line-heights, weights, letter-spacing per style
   - spacing, radius, shadow, motion durations and easings, breakpoints
4. **Component library** — every component in §6 with all states.
5. **Screens** — everything in §5, desktop and mobile, per the priority tiers; P1 screens in both themes and both languages.
6. **Flow prototypes** — clickable for: sign-in → onboarding; Send money end to end (including "sent for approval"); Scan to pay on mobile; issue a card; simple trade.
7. **Annotations** — where behaviour isn't obvious from the picture: what's sticky, what collapses at which breakpoint, what animates, truncation rules.
8. **Open questions and deviations** — anything you changed from this brief, and why.

**Suggested order of work:** brand directions → tokens and core components → app shell → Home, Accounts, Move money → remaining areas. Pause for feedback after the brand directions and after the first three P1 screens.
