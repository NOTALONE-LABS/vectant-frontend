# Screens and flows

Open `screens/index.html`. It is one responsive, clickable prototype, not a set of static pictures: resize the window to see desktop (1440), tablet and mobile (390). The Preview control switches language (English, Simplified Chinese), theme (light, dark) and whether the Send flow succeeds or fails. Deep links: `#home`, `#accounts`, `#send`.

All data is sample data. `screens/app.js` is plain JavaScript written to show layout, copy and behaviour. Do not port it; rebuild each piece in React on Radix using the notes below.

## Status

| Brief section | Screen | Status |
|---|---|---|
| 5.2 | Sidebar expanded and collapsed, top bar, mobile tab bar, More sheet, workspace menu, Move money launcher | Designed |
| 5.2 | Business switcher, command palette, notifications panel | Entry points only |
| 5.3 | Home | Designed. First-run version with setup checklist still to do |
| 5.4 | Accounts overview | Designed |
| 5.4 | Virtual account detail, wallet detail, open account or create wallet | To do |
| 5.5 | Send: from and to, amount, review, confirm it's you, results (sent, sent for approval, failed) | Designed |
| 5.5 | Transfer and Convert, Receive, Scan to pay, Add recipient | To do |
| 5.1, 5.13 | Sign-in and onboarding, state patterns | To do |

Anything marked "to do" shows a toast in the prototype that says so.

## App shell

- **Sidebar (desktop, 1024 and up).** 248 px, deep cobalt (`sidebar` token: cobalt 800 in light, cobalt 950 in dark). This is the brand surface of the app; content surfaces stay neutral. Text on it uses `brand-foreground` and `brand-muted`. The Move money button is inverted (white with cobalt label) so it remains the strongest element on the rail.
- **Collapse.** The panel button in the sidebar header collapses it to a 64 px icon rail; an expand button then appears at the start of the top bar. Collapsed items show a tooltip with their label. Remember the choice per user.
- **Tablet (768 to 1023).** Always the 64 px icon rail. No toggle.
- **Mobile (under 768).** No sidebar. Top bar: business switcher (name truncates at the end), search, notifications. Bottom tab bar with five slots: Home, Accounts, Move money (raised 52 px cobalt circle), Cards, More. The tab bar is fixed and adds the bottom safe-area inset. More opens a bottom sheet listing Payments, Earn, Borrow, Trade, Team, Settings.
- **Workspace menu.** Opens upward from the business button at the bottom of the sidebar. Contains switch business, Team, Settings, language, theme, sign out. Radix `DropdownMenu`. In the collapsed rail it opens beside the rail.
- **Hidden, not disabled.** Navigation items the business or role cannot use are removed. The groups close up; an empty group loses its label.
- **Sticky.** Sidebar and top bar are fixed; only the content area scrolls. Content is centred with a 1200 px max width.
- **Badges.** Payments shows a count of approvals waiting for the user.

## Move money launcher

Opened by the sidebar button or the mobile centre tab. Desktop: small centred dialog. Mobile: bottom sheet. Five rows, each an icon, a verb and one line of explanation: Send, Transfer between my accounts, Convert, Receive, Scan to pay. Rows the role cannot use are hidden. On desktop, Scan to pay will lead to the "continue on your phone" hand-off.

## Home

- **Order on desktop (1280 and up):** two columns. Left (two thirds): total balance, then Money in and out. Right (one third): Needs attention. Recent activity spans the full width below. Under 1280 everything stacks in one column in this order: balance, money in and out, needs attention, recent activity.
- **Total balance.** The only `numeric-xl` on the page (steps down to `numeric-lg` on mobile). Reporting currency is named in the label. Below it, the month's change as a delta with arrow and sign.
- **Split.** Cash, Crypto, Invested, Borrowed as stat tiles, with a proportional bar above. Borrowed is a liability: it is shown as a negative amount and is not a segment of the bar. Segment colours are categorical chart colours with a matching square beside each label, so colour is never the only key.
- **Money in and out.** Period control (30 days, 90 days, 12 months), two totals, paired bars per period. In is `chart-1`, out is `chart-7`. Hovering or focusing a bar shows its value. The y axis is in thousands of the reporting currency.
- **Needs attention.** At most five rows; each is a full-width button that opens the thing to act on. Icon colour carries severity together with the wording: amber for approvals and loan warnings, red for failures, cobalt for requests. When empty, the card is removed, not shown empty.
- **Recent activity.** Six rows, then "See all" to Payments. Desktop shows an account column; mobile hides it. Names truncate at the end. Incoming amounts are green with a plus; outgoing amounts are in the text colour with a minus; status chips appear only when the status is not "completed".

## Accounts

- Two groups, Cash accounts and Crypto wallets, each with a heading and its total in the reporting currency.
- Cards flow in an auto-fill grid, minimum 260 px wide, so four fit at 1440 and one at 390. The last tile in each group is a dashed "Open a cash account" or "Create a wallet" tile.
- Cash card: circular flag with the currency code beside it (a flag alone is ambiguous), account name, currency and jurisdiction, balance in `numeric-md`. A zero balance is shown as `S$0.00`, not hidden or greyed.
- Wallet card: chain mark, wallet name, chain and asset count, value in the reporting currency, and the largest holdings on one muted line.
- The whole card is one button that opens the detail page.
- Flags and chain marks are placeholders (two- and three-letter codes) until artwork is licensed.

## Send money

Desktop: a 520 px panel centred over the current page with a dimmed overlay. Mobile: a full-height sheet with a grabber. The header has Back (hidden on step 1 and on the result), the title, and Close. A four-segment stepper sits under the header. The primary button is pinned to the bottom of the panel and adds the safe-area inset on mobile. Closing before the confirm step asks nothing and discards nothing visible: keep the draft so reopening resumes it.

1. **From and to.** Source account as a single picker row showing name, currency and available balance. Destination tabs: Recipients, My accounts, Wallet address. Recipients are radio cards with name and a masked account line. Continue is disabled until a destination is chosen.
2. **Amount.** Two linked amount inputs, "You send" and "Recipient gets", either can be edited. Between them, the rate. Below, the quote: fee, arrival, and a quiet expiry bar. Entering more than the available balance turns the helper line red with the reason and disables Review.
3. **Review.** One plain sentence first, then the details as label and value pairs. If the payment needs approval, an info alert says how many approvals, why (the rule), and who can give them, and the button reads "Send for approval". Otherwise the button names the amount: "Send US$8,000.00". Crypto sends add the irreversible-payment warning alert here.
4. **Confirm and result.** "Confirm it's you": passkey as the primary action, with a six-digit authenticator code as the alternative. The same sheet is reused before any sensitive action. Results:
   - **Payment sent:** the three bars of the symbol rise in sequence, then a timeline (created, sent, on its way, arrives).
   - **Sent for approval:** amber clock, the same timeline with "Waiting for approval" as the current step and the approvers named.
   - **Payment failed:** red mark, what happened, confirmation that no money left the account, what to do, and a support reference in mono. Buttons: Close and Try again (returns to Review with everything kept).

In the prototype, amounts above US$10,000 take the approval path; lower amounts are sent directly. Use the Preview control to see the failed result.

Step changes animate as described in `docs/foundations.md`. Focus moves to the panel on open, is trapped inside it, and returns to the trigger on close. Escape closes it.
