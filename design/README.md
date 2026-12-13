# Vectant design system

Brand identity and UI foundations for Vectant, the neobank for businesses. This folder is the hand-off from design to engineering. It is written so a coding agent (Claude Code) or an engineer can build from it without guessing.

**Status: v0.2.0.** Brand and foundations are done, and the app shell, Home, Accounts, Cards, Send money and Transfer are designed as a clickable prototype. The brief asks for a pause for feedback at this point. See [Roadmap](#roadmap).

## Start here

Open `index.html` in a browser, then `screens/index.html` for the app prototype. `index.html` is the brand sheet: logo directions, colour, type, foundations, core components and voice, with theme and language switches. It loads `tokens/tokens.css` and `components/components.css` and nothing else of ours, so what you see is exactly what the tokens produce.

## What is in this folder

| Path | What it is | Edit by hand? |
|---|---|---|
| `index.html` | Brand sheet and live preview of everything below | Yes |
| `brand/logo/*.svg` | Symbol, wordmark, lock-up, app icon, favicon, light and dark | No, run `scripts/build_logo.py` |
| `tokens/tokens.json` | **Source of truth for values.** Colour (light and dark), type, space, radius, shadow, motion, breakpoints, layout | No, run `scripts/build_tokens.py` |
| `tokens/tokens.css` | The same tokens as CSS custom properties, with dark theme, Chinese and reduced-motion overrides | No, generated |
| `tokens/tailwind.preset.js` | Tailwind preset that maps utility names to the CSS variables | No, generated |
| `components/components.css` | Reference look for the core components in plain CSS, including the card face | Yes |
| `screens/index.html`, `app.css`, `app.js` | Clickable, responsive prototype of the app shell, Home, Accounts and Send money. Reference only, not production code | Yes |
| `docs/screens.md` | Screen-by-screen annotations: layout, breakpoints, what is sticky, truncation, states | Yes |
| `docs/foundations.md` | Rules for colour, type, bilingual text, spacing, icons, motion, illustration, voice | Yes |
| `docs/components.md` | Component specs: anatomy, states, behaviour, Radix mapping | Yes |
| `docs/contrast-report.md` | WCAG contrast ratio for every token pair, both themes | No, generated |
| `docs/open-questions.md` | Deviations from the brief and decisions that need the founder | Yes |
| `scripts/` | Generators for logos and tokens (Python 3; `pip install coloraide` for the contrast report) | Yes |

## How to build from this (for Claude Code)

The app stack named in the brief is React, Tailwind CSS and Radix UI.

1. **Tokens.** Import `design/tokens/tokens.css` once at the app root. Add `design/tokens/tailwind.preset.js` to `presets` in the Tailwind config. The preset uses Tailwind v3 syntax; on Tailwind v4, map the same CSS variables in an `@theme` block instead. Never hard-code a hex value, pixel size or duration in a component. If a value is missing, add it to `scripts/build_tokens.py` and regenerate.
2. **Theme.** Light is the default. Dark applies when `<html data-theme="dark">`, or by OS preference when the attribute is absent. Store the user's choice (light, dark, system) and set or remove the attribute.
3. **Language.** Set `<html lang="en">` or `<html lang="zh-Hans">`. `tokens.css` switches to taller line-heights and zero tracking under `:lang(zh)`. All copy goes through i18n keys; no text in images; layouts must tolerate text 40% longer or shorter.
4. **Fonts.** Install `@fontsource-variable/inter` and `@fontsource-variable/geist-mono` (both SIL Open Font License). Do not ship Chinese web fonts; the stack falls through to PingFang SC, Noto Sans SC and Microsoft YaHei.
5. **Icons.** `lucide-react`, `strokeWidth={1.5}`, sizes 16, 20 and 24.
6. **Components.** Build each component in `docs/components.md` on the named Radix primitive. `components/components.css` shows the intended look and every state; translate it to Tailwind classes, keeping the token names.
7. **Numbers.** Every amount, rate and date column uses tabular figures (`font-variant-numeric: tabular-nums`, the `.num` class in the reference CSS). Format with `Intl.NumberFormat` and `Intl.DateTimeFormat` for the active locale.
8. **Logo.** Use the SVG files as they are. `symbol.svg`, `wordmark.svg` and `lockup.svg` use `currentColor` so they follow the text colour; the `-light` and `-dark` files have fixed colours for places CSS cannot reach (emails, social cards).

## Decisions made so far

- **Logo:** direction B, Magnitude, chosen by the founder on 13 Dec 2026. Three parallel vectors of growing length on one baseline.
- **Accent:** a deep, true cobalt, asked for by the founder so the physical card looks premium. `accent` is `#0c56bc` in light and `#66a7ff` in dark. `brand` (`#034297`) is the card face, app icon and navigation rail. Neutrals are tinted toward it.
- **Card:** one field of deep cobalt with the three bars tone on tone and a numberless front. See the Card section of the brand sheet.
- **Navigation rail:** the desktop sidebar is deep cobalt; content surfaces stay neutral.
- **Type:** Inter for everything, numerals at weight 550 with tabular figures. Geist Mono for addresses, IBANs and codes only.
- **Shape:** 8 px radius on controls, 16 px on cards, 24 px on sheets. Borders carry structure; shadows are only for things that float.
- **Icons:** Lucide, 1.5 px stroke.

The logo is confirmed. The rest are recommendations until the founder confirms them.

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Brand directions, logo assets, tokens, foundations, first core components, card face | Done |
| 2 | App shell (5.2), Home, Accounts overview, Send money flow, Transfer and Convert (cash and crypto), Cards (list, detail, issue a card), Help centre and support chat | Done, awaiting feedback |
| 2b | Full component library (brief section 6) with all states; remaining shell pieces (command palette, notifications, business switcher) | Not started |
| 3 | Remaining P1 screens: sign-in and onboarding, account and wallet detail, the other Move money variants (Transfer, Convert, Receive, Scan to pay, Add recipient), Home first run, state patterns | Not started |
| 4 | P2 and P3 areas: Payments, Earn, Borrow, Trade, Team, Settings. Flow for simple trade | Not started |

The design brief is in `docs/DESIGN_BRIEF.md`. The founder's original product brief is in `docs/ORIGINAL_BRIEF.md`.
