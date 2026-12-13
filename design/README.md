# Vectant design system

Brand identity and UI foundations for Vectant, the neobank for businesses. This folder is the hand-off from design to engineering. It is written so a coding agent (Claude Code) or an engineer can build from it without guessing.

**Status: phase 1 of 4 (brand and foundations), v0.1.0, awaiting founder feedback.** The brief asks for a pause after the brand directions, so screens are not designed yet. See [Roadmap](#roadmap).

## Start here

Open `index.html` in a browser. It is the brand sheet: logo directions, colour, type, foundations, core components and voice, with theme and language switches. It loads `tokens/tokens.css` and `components/components.css` and nothing else of ours, so what you see is exactly what the tokens produce.

## What is in this folder

| Path | What it is | Edit by hand? |
|---|---|---|
| `index.html` | Brand sheet and live preview of everything below | Yes |
| `brand/logo/*.svg` | Symbol, wordmark, lock-up, app icon, favicon, light and dark | No, run `scripts/build_logo.py` |
| `tokens/tokens.json` | **Source of truth for values.** Colour (light and dark), type, space, radius, shadow, motion, breakpoints, layout | No, run `scripts/build_tokens.py` |
| `tokens/tokens.css` | The same tokens as CSS custom properties, with dark theme, Chinese and reduced-motion overrides | No, generated |
| `tokens/tailwind.preset.js` | Tailwind preset that maps utility names to the CSS variables | No, generated |
| `components/components.css` | Reference look for the core components in plain CSS | Yes |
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
- **Accent:** cobalt, `#3662ed` in light and `#78a2ff` in dark. Neutrals are tinted toward it.
- **Type:** Inter for everything, numerals at weight 550 with tabular figures. Geist Mono for addresses, IBANs and codes only.
- **Shape:** 8 px radius on controls, 16 px on cards, 24 px on sheets. Borders carry structure; shadows are only for things that float.
- **Icons:** Lucide, 1.5 px stroke.

The logo is confirmed. The rest are recommendations until the founder confirms them.

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Brand directions, logo assets, tokens, foundations, first core components | Done, awaiting feedback |
| 2 | Full component library (brief section 6) with all states, app shell (5.2) | Not started |
| 3 | P1 screens in both themes and both languages: sign-in and onboarding, Home, Accounts, Move money, state patterns. Clickable flows for sign-in to onboarding, Send money, Scan to pay | Not started. The brief asks for a second pause after Home, Accounts and Move money |
| 4 | P2 and P3 areas: Payments, Cards, Earn, Borrow, Trade, Team, Settings. Flows for issue a card and simple trade. Annotations | Not started |

The original brief is in `docs/DESIGN_BRIEF.md`.
