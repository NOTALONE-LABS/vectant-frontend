# Components

Phase 1 covers the components needed to judge the visual language. Each is shown live in `index.html` and styled in `components/components.css`. The remaining components from section 6 of the brief are listed at the end and come in phase 2.

Shared rules for every component:

- **Focus:** a 2 px `focus-ring` outline offset by 2 px, on `:focus-visible` only. Inputs use a border colour change plus a 3 px `accent-border` halo instead.
- **Disabled:** `surface-sunken` fill and `text-disabled` label. Remember the brief: items a role cannot use are hidden, not disabled. Disabled is for "not yet" (form incomplete), never for "not allowed".
- **Loading:** the control keeps its width; a 14 px spinner replaces the leading icon and the label changes to the action in progress ("Sending").
- **Touch:** on screens under 768 px, interactive rows and controls are at least 44 px tall.

## Button

Radix: none needed (`<button>`); use `Slot` for `asChild`.

| Variant | Use |
|---|---|
| `primary` | The one main action of the screen or dialog |
| `secondary` | Everything else that deserves a button |
| `ghost` | Low-emphasis actions in toolbars and dialogs (Cancel, Back) |
| `destructive` | Irreversible or harmful actions, only inside a confirmation step |

Sizes: `sm` 32, `md` 40 (default), `lg` 48. On mobile the primary button of a flow is `lg`, full width, pinned above the bottom safe area. States: default, hover, focus-visible, active (scale 0.98), disabled, loading. Icon buttons are square at the same heights and always have an `aria-label`.

## Text field

Radix: `Label`, plus `Form` if used. Height 44. Label above, optional hint below, error replaces the hint. Error text starts with an alert icon and says how to fix the problem. Structured values (IBAN, account number, address) use the mono style and are grouped in fours as the user types. Labels never truncate; they wrap.

## Switch

Radix: `Switch`. 40 × 24 with a 20 px thumb. Off is `border-strong`, on is `accent`. The label sits beside it and is part of the hit area.

## Amount input

The centrepiece of Move money, Convert and Trade.

- Anatomy: small label ("You send"), the amount in `numeric-lg`, a currency selector pill (asset icon, code, chevron), and a helper line (available balance, or an error).
- The amount formats as the user types using the locale's grouping. Decimal places follow the currency (2 for USD, 0 for JPY, up to 8 for crypto, trimmed).
- Tapping the currency pill opens the account or asset picker (dialog on desktop, sheet on mobile).
- A swap control between two linked amount inputs lets the user enter in either currency; the other side updates from the live quote.
- Over-balance: border and helper turn `negative`, helper reads "That's more than your available US$284,930.42", and the primary button is disabled.
- `inputmode="decimal"` so mobile shows the numeric keypad.

## Amount display

Sizes `xl`, `lg`, `md`, and inline at body size. Tabular figures always. Decimals and trailing currency codes may use `text-muted`. Incoming amounts take `positive` and a `+`; outgoing amounts take the normal text colour and a `−` (U+2212). Changes over time use the `delta` style: arrow icon, sign, amount, in `positive` or `negative`.

Very large values do not shrink below `numeric-md`; from seven figures on screens under 640 px, `numeric-xl` steps down to `numeric-lg`.

## Asset icon and currency flag

24 px circle, 40 px in pickers. See `docs/foundations.md`.

## Status chip and badge

Radix: none. Height 24, full radius, caption type. Variants: neutral, positive, negative, warning, info, accent. Non-neutral chips carry an icon. Standard transaction statuses:

| Status | Variant | Icon |
|---|---|---|
| Completed | positive | check |
| Processing | info | info or loader |
| Needs approval / Pending | warning | clock |
| Scheduled | neutral | none |
| Failed / Rejected | negative | x |

Badge: a 20 px accent pill for counts (approvals waiting). Shows "99+" above 99.

## Card

`surface`, 1 px `border`, radius 16, padding 24 (16 on mobile). No shadow at rest. Interactive cards get `border-strong` and `shadow-sm` on hover and are a single focusable target.

## Stat tile

Muted label above an amount in `numeric-md`. Optional delta below. Tiles sit in an auto-fit grid and wrap; they never truncate the amount.

## List row

Min height 64. Leading 40 px icon circle or avatar, a two-line main block that truncates with an ellipsis, and a trailing block aligned to the end with the amount and an optional chip. On desktop the same data is a table row; under 768 px each row becomes this card-list row. Truncation: names truncate at the end; addresses and IBANs truncate in the middle (first 6 and last 4 characters).

## Quote summary

A `surface-sunken` well with label and value pairs: exchange rate, fee, recipient gets, arrives. Values are end-aligned with tabular figures. The last line is the quiet expiry indicator (clock icon, "Rate held for 24 s", 2 px shrinking bar). When the quote refreshes, changed values cross-fade over `duration-base`; nothing jumps.

## Address display

Mono text, truncated in the middle, with a network tag chip and a copy button. Copy shows a toast ("Address copied") and swaps the icon to a check for 1.5 s. The full value is available on hover (tooltip) and to screen readers. A crypto address is never shown without its network.

## Health meter

For Borrow. A segmented track (healthy, caution, at risk) with a thumb at the current loan-to-value, a text chip that names the state and the figure, and the liquidation point labelled on the scale. The chip and the text carry the meaning; the colours support it. Built on Radix `Progress` semantics (`role="meter"` with value text).

## Inline alert, toast

Alert variants: info, warning, negative. Icon, a bold first sentence, optional link. Used for irreversible-payment warnings, network warnings and failures.

Toast: Radix `Toast`. Inverted surface (`text` as background), one line, optional action. Bottom centre on mobile above the tab bar, bottom end on desktop. Auto-dismiss after 5 s, or stays until dismissed if it has an action.

## Payment card face

`.pay-card` in `components/components.css`. ID-1 proportions (ratio 1.586), 14 px radius at 340 px wide. Variants:

| Variant | Look | Shows |
|---|---|---|
| Physical | `brand` field, bars in `brand-deep` tone on tone, chip outline | Lock-up, cardholder name, business name, scheme mark. No number |
| Virtual | `brand-deep` field with a `brand` hairline, bars in `brand` | Lock-up, "Virtual" chip, name, last four and expiry, scheme mark |
| Frozen | Either variant, desaturated | Adds a "Frozen" chip. The chip, not the colour, carries the state |

The card looks the same in light and dark themes. Long names truncate with an ellipsis on one line. The scheme mark area is a placeholder until the card scheme is chosen. In lists, the tile sits above holder, status and a spend-against-limit bar (Cards area, phase 4).

## Tabs, stepper, skeleton

Tabs: Radix `Tabs`. Underline style, 2 px accent indicator that slides between tabs over `duration-base`. On mobile the list scrolls horizontally.

Stepper: a row of 3 px segments, filled to the current step, with "Step 2 of 4" as accessible text. The wizard version (onboarding) adds step names on desktop.

Skeleton: blocks that match the final layout's sizes, shimmer every 1.4 s, static under reduced motion.

## Still to design (phase 2)

Select, combobox, checkbox, radio, slider, date picker, file upload, one-time-code input, search, account picker, recipient picker, sidebar item, tab bar, breadcrumbs, pagination, command palette, adaptive dialog, drawer, popover, tooltip, accordion, table, avatar group, timeline, progress, banner, and the charts (line and area, bar, donut, sparkline, candlestick).
