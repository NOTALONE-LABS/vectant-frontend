# Vectant frontend

Web app for Vectant, the neobank for businesses. One responsive app for desktop and mobile, in English and Simplified Chinese.

- **Plan:** [`docs/FRONTEND_PLAN.md`](docs/FRONTEND_PLAN.md) — architecture, every screen, build order.
- **Design:** [`design/`](design/README.md) — brand, tokens, component specs and the clickable prototype. The app imports its tokens directly from there.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. There is no backend yet: the app talks to a mock API that runs in the browser (`src/mocks`), seeded with the sample business from the design prototype. Set `NEXT_PUBLIC_API_MOCKING=off` to call a real API at `/api/v1`.

## Checks

| Command | What it does |
|---|---|
| `npm run lint` | ESLint |
| `npm run typecheck` | Generates route types, then TypeScript |
| `npm test` | Unit tests (Vitest) |
| `npm run check:messages` | Confirms both languages have the same message keys |
| `npm run build` | Production build |

## Where things are

| Path | Contents |
|---|---|
| `src/app/[locale]` | Routes and layouts. Thin: pages render feature components |
| `src/features/*` | One folder per product area (shell, home, accounts, …) |
| `src/components/ui` | Design-system primitives |
| `src/components/shared` | Money-specific components (`Amount`, `TransactionRow`, …) |
| `src/lib` | API client, access control, money, i18n, theme |
| `src/mocks` | Mock API handlers and seed data |
| `messages/` | Translations |

## Conventions

- **Tokens only.** Colours, type, radius, shadow and motion come from `design/tokens`. Utilities are named after tokens (`bg-surface`, `text-text-muted`, `text-numeric-xl`). The design spacing scale is intentionally short; use a bracketed value (`h-[36px]`) for a size it does not include.
- **Money is never a float.** Amounts are decimal strings handled through `src/lib/money` and rendered with `<Amount>`.
- **Hidden, not disabled.** Anything a role or business cannot use is removed via `useAccess()`; disabled is only for incomplete forms.
- **All copy goes through `messages/`.** Add every key to both languages.

## Status

Every area is built against the mock backend (`src/mocks`), in English and Simplified Chinese, light and dark, desktop and mobile:

- Sign-in, invites, onboarding (with automatic wallet creation) and verification status
- Home, Accounts (cash account and wallet detail, open an account, add a wallet)
- Move money: Send, Transfer, Convert, Receive, Scan to pay, Add recipient, with wallet signing for self-custody wallets
- Payments: activity and export, transaction page, recipients, approvals, batch payouts, scheduled payments
- Cards, Earn, Borrow, Trade
- Team, Settings, command palette (⌘K), notifications, business switcher
- Help centre and support chat

Use the flask button (bottom right) to view the app as another team member, change the verification state, make the next payment fail, or start as an empty business.

Screens the design has not drawn yet are listed in `docs/design-review.md`. The proposed backend contract is `docs/API_PROPOSAL.md`.
