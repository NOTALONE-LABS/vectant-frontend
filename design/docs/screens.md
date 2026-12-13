# Screens and flows

Open `screens/index.html`. It is one responsive, clickable prototype, not a set of static pictures: resize the window to see desktop (1440), tablet and mobile (390). The Preview control switches language (English, Simplified Chinese), theme (light, dark) and whether the Send flow succeeds or fails. Deep links: `#home`, `#accounts`, `#cards`, `#help`, `#chat`, `#send`, `#transfer`, `#convert`, `#issue-card`.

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
| 5.5 | Transfer and Convert between own cash accounts and crypto wallets | Designed |
| 5.5 | Receive, Scan to pay, Add recipient | To do |
| 5.7 | Cards: list, card detail, issue a card | Designed (light and dark) |
| New | Help centre with FAQ, and support chat (asked for by the founder, not in the brief) | Designed |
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

## Transfer and Convert

Both launcher entries open the same three-step flow for moving value between anything the business holds: cash accounts and crypto wallet balances (ETH and USDC on Ethereum, APT on Aptos). Only the title and the button verb differ. Convert opens with a destination already chosen. Deep links: `#transfer`, `#convert`.

**Conversion rules (from the founder, 13 Dec 2026).** `canConvert` in `screens/app.js` is the reference.

| From | To | Allowed |
|---|---|---|
| Cash | Cash in another currency | Yes. It settles over stablecoin rails in the background. The interface never mentions this: the user sees one rate and one fee |
| Cash | Stablecoin (USDC), and back | Yes, for every currency the business has a virtual account in |
| Crypto | Crypto (including stablecoins) | Yes |
| Cash | Other crypto (ETH, APT), and back | Not directly. The destination is hidden, and a one-line hint under the list says to convert to USDC first |

Destinations that are not allowed are hidden, not disabled, in line with the navigation rule. The hint under the To list changes with the source so the user always knows why something is missing.

1. **From and to.** From is a single row showing the current source and its available balance, with Change, which swaps the step for a full list. To is a radio list grouped under "Cash accounts" and "Crypto wallets". Each row shows the name or ticker and, on the second line, the wallet and the balance. Holdings with a zero balance are left out of From. The holding chosen in From is removed from To.
2. **Amount.** The same linked amount inputs as Send. Decimal places follow the asset: 2 for currencies, USDC and APT, 4 for ETH (up to 8 when typed). The rate line always quotes the dearer unit first so the figure is readable ("1 ETH = US$2,857.21", never "1 USD = 0.00035 ETH"). The quote lists the conversion fee with its percentage, a network fee line that says there is none because the funds stay inside Vectant (shown only when crypto is involved), and arrival. For ETH and APT the expiry reads "Price held for 24 s"; for currencies and USDC it reads "Rate held".
3. **Review.** One sentence, then price or rate, fee in the source asset, and both balances after the move. When either side is ETH or APT, an amber alert explains that the price moves: buying says the value will rise and fall and can be converted back at the price then; selling says buying back later may cost more or less. USDC does not show this alert. An info alert states that moving money between own accounts and wallets needs no approval, so there is no "confirm it's you" step.

Result: the rising-bars success mark, the amount that arrived, both new balances, the price obtained, and "Make another" beside Done.

This flow never leaves Vectant, so it is not the irreversible on-chain send. Sending crypto to an outside address is a variant of Send (Wallet address tab) and carries the network and irreversibility warnings; that variant is still to design.

## Help centre

Reached from the question-mark button in the top bar, from the workspace menu, and from the More sheet on mobile. It is not a main navigation item.

- **Search** first: a 48 px field under the title. Results replace the page content as the user types (article titles with the matching line); the empty result state offers chat.
- **Browse by topic:** seven cards that mirror the product areas, each with an icon, a one-line scope and an article count. Auto-fill grid, minimum 260 px.
- **Common questions:** an accordion (Radix `Accordion`, single item open at a time, first one open by default). The chevron rotates over `duration-base`. Answers stay under 68 characters wide.
- **Side column (stacks under the content below 1280):** Chat with us (the one primary button on the page), Email support and Guides as rows, and a service status line with a green dot plus words.
- **Article template (not drawn):** breadcrumb back to the topic, `h1` title, body at reading width (640), a "Was this helpful?" row, and the same Chat card at the end.
- The FAQ answers in the prototype are placeholder copy written to fit the design. Times and terms must be replaced with the real ones.

## Support chat

- **Desktop:** a 384 px floating panel anchored to the bottom corner, non-modal, so the user can keep working and look things up while chatting. It stays open across pages. **Mobile:** a full-height sheet.
- **Header:** symbol, "Vectant support", and one status line that always says who is answering: the assistant now, or the named person.
- **Who is speaking is never ambiguous.** Each incoming message is labelled "Vectant assistant · automated" or with the agent's name. The assistant uses a neutral bubble, a person uses the cobalt-tinted bubble, the user's own messages are solid cobalt and end-aligned. A centred system line marks the hand-over ("Jonas from Vectant support joined. He can see this conversation.").
- **Suggested questions** sit above the input as chips while the assistant is answering, and always include "Talk to a person". They disappear once a person joins.
- **Context.** When chat is opened from a specific item (for example "Get help with this payment" on a failed payment), a context card for that item is pinned at the top of the conversation and sent along, so nobody has to ask for a reference number.
- **Input:** a single line that grows to four lines, send button, Enter sends. On mobile the input is 16 px to stop iOS zooming.
- **Safety line** under the input: "We'll never ask for your password, codes or full card number." Card numbers typed into chat should be masked before sending.
- Typing indicator: three dots, static under reduced motion. New messages scroll into view unless the user has scrolled up.
- The replies in the prototype are scripted samples.

## Cards

- **List.** Header with the one primary action, Issue a card. A summary row: spent this month, active cards, funding balance. Tabs: All, Active, Frozen, each with a count. Tiles flow in an auto-fill grid (minimum 300 px, one column on mobile).
- **Tile.** The card face, then holder with avatar, a line with label, type and last four, and spend against the monthly limit as figures plus a 6 px meter. From 90% the meter turns amber and a chip states the percentage; the chip carries the meaning, not the colour. Frozen cards are desaturated and carry a Frozen chip on the face. The whole tile opens the detail page.
- **Detail, layout.** A back link to Cards, the card label as the title, a status chip. From 1024 px: two columns, the card and its actions on the left (400 px), limits and controls on the right. Below that everything stacks: card, actions, card details, limits, controls, payments.
- **Freeze.** One tap, no confirmation, because it is instantly reversible. A toast confirms it. The button becomes a primary Unfreeze. While frozen, Show details is disabled and the helper text says why.
- **Secure area.** Card number, expiry and security code appear only inside this box, which has a stronger outline, a sunken fill and a lock, so it reads as a different kind of surface. Details are masked by default. Show details triggers the "confirm it's you" sheet, then reveals them in mono for 30 seconds, with a Hide button and a line saying they will hide again. Never render these values anywhere else, and never keep them in client state after they hide.
- **Limits.** Spend meter, monthly limit, per-payment limit, reset date, funding source. Edit opens the same amount input used in the issue flow.
- **Where it can be used.** Switch rows with a one-line explanation each. A control locked by company policy is shown off with the reason.
- **Card payments.** The standard activity rows. A declined payment keeps its amount in the text colour with no sign, and a red Declined chip with the reason in the second line.

### Issue a card

The shared four-step panel. Holder (team members as radio cards, with a link to invite someone new), type (Virtual or Physical; choosing Physical reveals the delivery address, prefilled with the business address), funding source (wallet balances), limits (monthly limit as the large amount input, per-payment limit, and a summary of the choices). The result shows the new card face. For a physical card the copy says the virtual copy works now and when the physical one arrives.

## Prototype notes

In the prototype, amounts above US$10,000 take the approval path; lower amounts are sent directly. Use the Preview control to see the failed result.

Step changes animate as described in `docs/foundations.md`. Focus moves to the panel on open, is trapped inside it, and returns to the trigger on close. Escape closes it.
