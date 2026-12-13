# Foundations

Values live in `tokens/tokens.json`. This file holds the rules for using them.

## Colour

- Content surfaces are near-neutral. Cobalt appears in two ways: as the brand surface (the navigation rail, the card, the app icon) and as `accent`. `accent` appears on the one primary action per screen, on selected states, on links and on focus rings. If two accent-filled buttons are visible at once, one of them is wrong.
- `positive`, `negative` and `warning` mean money in or success, money failed or destructive, and needs care. They are never decorative. `info` is for neutral system status such as "Processing".
- Colour is never the only signal. A gain shows `+` and an up arrow as well as green. A status chip always has text, and an icon when the status is not neutral.
- Outgoing amounts are shown in the normal text colour with a minus sign (U+2212), not in red. Red is kept for failure, so a list of ordinary payments does not look like a list of errors.

| Token | Use |
|---|---|
| `background` | Page canvas |
| `surface` | Cards, panels, inputs |
| `surface-raised` | Popovers, dialogs, sheets, toasts (with a shadow) |
| `surface-sunken` | Wells: quote summary, hover fills, disabled fills, table header |
| `border` | Dividers and card outlines (decorative) |
| `border-strong` | Input outlines and other boundaries that must reach 3:1 |
| `text`, `text-muted`, `text-disabled` | Primary copy, secondary copy, disabled copy. `text-muted` passes 4.5:1 on every surface |
| `accent`, `accent-hover`, `accent-active`, `accent-foreground` | Filled primary controls and their label colour |
| `accent-text` | Accent-coloured text and links (darker than `accent` in light, lighter in dark, so it passes 4.5:1) |
| `accent-subtle`, `accent-border` | Selected rows, accent chips, focus halo |
| `{status}` | Status text and icons |
| `{status}-solid` | Filled status shapes: meter segments, destructive button |
| `{status}-subtle`, `{status}-border` | Chip and alert backgrounds and outlines |
| `brand`, `brand-deep` | Brand surfaces, the same in both themes: card face, app icon, sign-in panel. Deep cobalt and midnight cobalt |
| `brand-foreground`, `brand-muted` | Text and icons on brand surfaces and on the sidebar |
| `sidebar` | The desktop navigation rail: cobalt 800 in light, cobalt 950 in dark |
| `chart-1` to `chart-8` | Categorical series, in order. `chart-1` is the accent |

Dark theme is not an inversion. In dark, the accent becomes lighter (`accent-400`) and takes dark text, surfaces step up in lightness as they rise (`background` < `surface` < `surface-raised`), and shadows are heavier because borders do most of the work.

Charts: use the series in order, label series directly where space allows, and give lines distinct dash patterns when more than four are shown. The palette alternates light and dark steps so neighbouring series differ in lightness, not only hue. Gains and losses in charts use `positive` and `negative`, never the categorical colours.

## Typography

| Style | Size / line | Weight | Use |
|---|---|---|---|
| `numeric-xl` | 48 / 56 | 550 | The one hero balance on a page (desktop) |
| `numeric-lg` | 32 / 40 | 550 | Hero balance on mobile, amount input, account balances |
| `numeric-md` | 20 / 28 | 550 | Stat tiles, card balances |
| `display` | 40 / 48 | 600 | Sign-in and marketing moments only |
| `h1` | 28 / 36 | 600 | Page title |
| `h2` | 22 / 28 | 600 | Section title |
| `h3` | 17 / 24 | 600 | Card title, dialog title |
| `body` | 15 / 22 | 400 | Default text. `body-strong` is the same at 550 |
| `body-small` | 13 / 18 | 400 | Secondary lines, table cells, hints |
| `caption` | 12 / 16 | 500 | Labels, chips, timestamps |
| `mono` | 13 / 18 | 450 | Addresses, IBANs, account numbers, references, codes |

- **Numerals.** Tabular figures on every amount, rate, date column and countdown. In large amounts the decimals and the currency code may drop to `text-muted` so the whole units lead; the size stays the same so digits still align.
- **Chinese.** Under `:lang(zh)` every style takes a taller line-height (body 24, small 20, caption 18, h1 40) and letter-spacing becomes 0. Weights: Chinese system fonts have fewer weights, so 550 and 600 both resolve to the platform's medium or semibold; do not rely on the difference between them to carry meaning. Minimum Chinese text size is 12 px.
- **No meaning from case or italics.** Sentence case everywhere. No all-caps labels, no italic emphasis. Emphasis is weight or colour.
- **Line length.** Running text stays under about 65 Latin characters or 36 Chinese characters.

## Space, shape, depth

- Spacing is a 4 px grid. Inside components use 8, 12 and 16. Between components use 16 and 24. Between sections use 32, 48 and 64.
- Radius: 6 for chips and small buttons, 8 for buttons and inputs, 12 for alerts and wells, 16 for cards, 24 for sheets and dialogs. Nested radii step down one level.
- Elevation is shallow. Cards have a border and no shadow. `shadow-sm` is for hover on interactive cards, `shadow-md` for popovers and toasts, `shadow-lg` for dialogs and sheets. Nothing else floats.
- Layout: content max width 1200, reading and form width 640, flow panel 520, sidebar 248 (64 collapsed), top bar 56, mobile tab bar 64 plus the bottom safe area. Touch targets are at least 44 × 44.

## Iconography

Lucide, outline, 1.5 px stroke, round caps and joins. 16 in dense rows and buttons, 20 in navigation and list rows, 24 in empty states and the tab bar. Icons take the current text colour. A custom icon is drawn only when Lucide has none (likely: Aptos and chain marks, scan-to-pay variants), on the 24 grid with 2 px padding and the same stroke.

Asset icons (ETH, APT, USDC) and currency flags are 24 px circles, 40 px in pickers. Use official token artwork where the licence allows; fall back to the ticker's first letter on `surface-sunken`. Flags are circular and always paired with the currency code, because one currency can belong to several jurisdictions.

## Motion

Motion explains where something came from or confirms that something happened. It never decorates.

| Token | Value | Use |
|---|---|---|
| `duration-instant` | 80 ms | Press feedback |
| `duration-fast` | 150 ms | Hover, colour and border changes |
| `duration-base` | 200 ms | Step changes, popovers, switches, accordions |
| `duration-slow` | 250 ms | Success mark, dialog open on desktop |
| `duration-sheet` | 320 ms | Bottom sheet open (it travels further) |
| `ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Default |
| `ease-enter` / `ease-exit` | see tokens | Things arriving / leaving. Exits run at about 75% of the enter duration |

Key transitions:

- **Sheet open (mobile):** the sheet rises from the bottom edge with `duration-sheet` and `ease-enter`; the overlay fades in over `duration-base`. Dragging down past 30% of its height, or a fast flick, dismisses it.
- **Dialog open (desktop):** fades in and scales from 0.98 over `duration-slow`.
- **Step change (Move money):** the outgoing step fades and moves 8 px toward the start, the incoming step fades in from 8 px toward the end, `duration-base` in total. Going back reverses the direction. The stepper bar fills over the same time.
- **Success:** the three bars of the symbol rise in sequence (short, medium, tall) over `duration-slow` in total, then the progress timeline fades in. The same sequence, looped, is the full-page loading mark. No confetti.
- **Quote expiry:** a 2 px bar shrinks linearly. It is quiet by design; it turns `warning` only in the last 5 seconds.
- **Reduced motion:** all duration tokens become 0 ms. Opacity changes remain; nothing moves.

## Illustration and empty states

Small diagrams of points and vectors. A neutral dashed baseline, one accent path with one turn, one filled destination point. At most 120 × 80 px, strokes 1.5 to 2.5 px, no characters, no gradients, no shadows. Every empty state has one sentence that explains the feature and one action that starts it.

## Voice

Plain, direct, human. Write what a finance lead would say out loud.

| Do | Don't |
|---|---|
| Send money | Initiate transfer |
| This payment can't be reversed. | Warning: irreversible on-chain transaction! |
| Needs approval from 2 people in Finance | Pending multi-signatory authorisation |
| This IBAN is one digit short. Check it and try again. | Invalid input (error 4012) |
| Variable rate, currently 4.1% a year. It can go down. | Earn 4.1% APY guaranteed |
| Arrives today by 17:00 | Estimated settlement T+0 |
| Your role can't issue cards. Ask an admin for access. | Access denied |

- Buttons are verb first and say exactly what happens: "Send US$12,480.00", not "Confirm".
- Errors say what went wrong and what to do next. Support references go at the end, in mono.
- Crypto terms are used only where the user must act on them (network, address). Otherwise say "wallet", "send", "fee".
- Rates are never promises. Always label them variable or fixed, and leave room for the risk note.
- Sentence case. No exclamation marks around money. Chinese copy is written for Chinese, not translated word for word: "转账付款" for Move money, "付款" for Send money.
