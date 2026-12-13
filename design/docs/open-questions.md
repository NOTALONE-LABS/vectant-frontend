# Open questions and deviations

## Needs a decision from the founder

1. **Logo direction: decided.** The founder chose B (Magnitude) on 13 Dec 2026. A (Vector V) and C (Origin) stay in `index.html` for the record. Two things to know about B: it does not contain the letter V, so the wordmark carries the name; and rising bars are a familiar shape (signal strength, bar charts), so the trademark check in point 4 matters more for this mark than it would have for A.
2. **Accent colour: direction decided.** The founder asked for a deeper cobalt so the physical card looks premium (13 Dec 2026). The accent is now `#0c56bc`, with `#034297` for the card, app icon and sidebar. The exact shade is still easy to tune: the scale lives in `scripts/scales.json`, and `scripts/build_tokens.py` regenerates everything from it.
3. **Wordmark case.** Lower case "vectant". An upper-case initial is a one-line change in `scripts/build_logo.py`.
4. **Trademark check.** No search has been done on the name, the mark or the colour. This needs a legal check before launch.

## Deviations from the brief

1. **Outgoing amounts are not red.** The brief reserves red for negative. A normal outgoing payment is not negative news, so it uses the text colour with a minus sign. Red is kept for failed payments and losses. Incoming amounts are green with a plus sign.
2. **Chart palette is tuned per theme and includes two neutrals.** To keep eight series apart for colour-blind users at 3:1 against the surface, the palette alternates light and dark steps and includes a navy (near-white in dark) and a grey. Simulated protanopia, deuteranopia and tritanopia keep the closest pair at ΔE 5 or more, which is distinguishable but not generous, so charts with more than four series should also use direct labels or dash patterns.
3. **Two border tokens.** `border` (decorative dividers) does not reach 3:1 by design. `border-strong` does and is used wherever the border is the only thing that identifies a control, such as inputs.
4. **Extra tokens beyond the brief's list:** `surface-sunken`, `border-strong`, `text-disabled`, `accent-hover`, `accent-active`, `accent-text`, `accent-subtle`, `accent-border`, `focus-ring`, and `-solid` variants for status colours. They were needed to meet contrast in both themes.
5. **Numeric weight 550.** Balances use 550, between medium and semibold. This needs the variable Inter font. With static fonts, use 500.
6. **Cobalt sidebar.** The brief describes a near-neutral interface with one accent. After the founder asked for the app to feel more cobalt, the desktop sidebar became a deep cobalt surface. Content areas are still neutral and the accent still marks one primary action per screen.
7. **Numberless card front.** The card number, expiry and security code are on the back of the physical card and inside the secure reveal area in the app. This is a design recommendation; the card scheme and issuer must confirm it is allowed for the programme.
8. **Home: Borrowed is outside the split bar.** It is a liability, so it is shown as a negative figure beside Cash, Crypto and Invested, and is not a segment of the proportional bar.
9. **Scope of this delivery.** Brand, tokens, a first set of components, the app shell, Home, Accounts and the Send flow. The brief asks for a pause for feedback here; the remaining screens, the full component library and the other flows follow (see `README.md`).

10. **Help and chat are additions.** The brief has no help area. The founder asked for one, so Help is reachable from the top bar, the workspace menu and the More sheet, and chat opens from Help and from failure screens. Neither is in the main navigation.
11. **ETH and APT do not convert straight to cash.** This follows the founder's rule that only stablecoins convert to and from cash. The flow hides those destinations and tells the user to convert to USDC first. If the product should instead do both steps in one go, the flow needs one extra line in the quote and no other change.

## Open product questions that affect design

1. Which jurisdictions and currencies launch first? This sets the account-details layouts (IBAN, routing and account number, FPS, and so on) and the flags needed.
2. Which countries support Scan to pay, and which QR standards?
3. Which card scheme and issuer will the physical card use? Their brand rules set the size and position of the scheme mark, and whether a numberless metal card is available.
4. Reporting currency default: USD, or chosen at onboarding?
5. Is there a preferred Chinese name or transliteration for Vectant, or does the Latin wordmark stand alone in Chinese contexts?
6. Who answers chat: an AI assistant first with hand-over to staff (as designed), or staff only? What are the real support hours and reply times? The design shows "under 2 minutes" as a placeholder.
7. Should converting ETH or APT to cash be one step for the user (chained through USDC automatically), or two as designed?
8. Tailwind version (v3 or v4)? The preset is written for v3; v4 needs an `@theme` mapping of the same variables.
