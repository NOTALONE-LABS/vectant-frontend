# Open questions and deviations

## Needs a decision from the founder

1. **Logo direction: decided.** The founder chose B (Magnitude) on 13 Dec 2026. A (Vector V) and C (Origin) stay in `index.html` for the record. Two things to know about B: it does not contain the letter V, so the wordmark carries the name; and rising bars are a familiar shape (signal strength, bar charts), so the trademark check in point 4 matters more for this mark than it would have for A.
2. **Accent colour.** Cobalt `#3662ed`. Alternatives considered: a deeper ink blue (more bank, less future) and a violet (more crypto). Easy to change: one hue value in `scripts/build_tokens.py` regenerates everything.
3. **Wordmark case.** Lower case "vectant". An upper-case initial is a one-line change in `scripts/build_logo.py`.
4. **Trademark check.** No search has been done on the name, the mark or the colour. This needs a legal check before launch.

## Deviations from the brief

1. **Outgoing amounts are not red.** The brief reserves red for negative. A normal outgoing payment is not negative news, so it uses the text colour with a minus sign. Red is kept for failed payments and losses. Incoming amounts are green with a plus sign.
2. **Chart palette is tuned per theme and includes two neutrals.** To keep eight series apart for colour-blind users at 3:1 against the surface, the palette alternates light and dark steps and includes a navy (near-white in dark) and a grey. Simulated protanopia, deuteranopia and tritanopia keep the closest pair at ΔE 5 or more, which is distinguishable but not generous, so charts with more than four series should also use direct labels or dash patterns.
3. **Two border tokens.** `border` (decorative dividers) does not reach 3:1 by design. `border-strong` does and is used wherever the border is the only thing that identifies a control, such as inputs.
4. **Extra tokens beyond the brief's list:** `surface-sunken`, `border-strong`, `text-disabled`, `accent-hover`, `accent-active`, `accent-text`, `accent-subtle`, `accent-border`, `focus-ring`, and `-solid` variants for status colours. They were needed to meet contrast in both themes.
5. **Numeric weight 550.** Balances use 550, between medium and semibold. This needs the variable Inter font. With static fonts, use 500.
6. **Scope of this delivery.** Brand, tokens and a first set of components only. The brief asks for a pause for feedback after brand directions; screens, the full component library and the clickable flows follow in later phases (see `README.md`).

## Open product questions that affect design

1. Which jurisdictions and currencies launch first? This sets the account-details layouts (IBAN, routing and account number, FPS, and so on) and the flags needed.
2. Which countries support Scan to pay, and which QR standards?
3. Are physical cards in scope at launch, and is there a card scheme (Visa or Mastercard) whose brand rules constrain the card face?
4. Reporting currency default: USD, or chosen at onboarding?
5. Is there a preferred Chinese name or transliteration for Vectant, or does the Latin wordmark stand alone in Chinese contexts?
6. Tailwind version (v3 or v4)? The preset is written for v3; v4 needs an `@theme` mapping of the same variables.
