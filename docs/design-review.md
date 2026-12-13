# Screens for design review

The finished design (`design/`) covers the shell, Home, Accounts overview, the core Move money flows, Cards, Help and Chat. Everything below was built from the design brief, the plan and the existing components because the design has not drawn it yet. Each one works end to end against the mock and follows the tokens, but layout and wording are ours. Please review and send changes; they are cheap to make now.

| Area | Screens built provisionally | Where |
|---|---|---|
| Sign-in | Sign-in (Google, passkey, email code), code entry, two-step verification, invite acceptance | `src/app/[locale]/(public)` |
| Onboarding | 7-step wizard incl. "Your wallets" (automatic creation), verification status page, preview banner | `src/features/onboarding` |
| Accounts | Cash account detail with rails tabs and statements, wallet detail with deposit QR and backup, Open a cash account (by region), Add a wallet, Home setup checklist | `src/features/accounts`, `src/features/home` |
| Move money | Send to a wallet address, "Sign with your wallet" step, Receive, Scan to pay (camera, upload, desktop hand-off), Add recipient | `src/features/move` |
| Payments | Activity with filters and export, transaction page, recipients, approvals queue, batch payouts, scheduled payments | `src/features/payments` |
| Earn | Products, product page with rate chart, positions, deposit, redeem | `src/features/earn` |
| Borrow | Overview, new loan with LTV slider and health meter, loan page, repay, add collateral | `src/features/borrow` |
| Trade | Markets, market page (Simple and Pro), order ticket incl. perps and risk acknowledgement, portfolio, orders, market-closed state | `src/features/trade` |
| Team | Members, member detail, invite, roles matrix and custom roles, approval rules, activity log | `src/features/team` |
| Settings | Business profile and documents, security (passkeys, 2FA, devices, wallet backup), notifications, preferences | `src/features/settings` |
| Shell | Command palette, notifications panel, business switcher | `src/features/palette`, `src/features/notifications` |
| Help | Topic page | `src/features/help` |

## Decisions taken without the design (please confirm)

- Rejecting an approval does not ask "Confirm it's you" (no money moves); approving does.
- Redeeming from Earn and transfers between own holdings skip the identity step, matching the Transfer rule.
- After a wallet send is approved, the initiator signs. The copy says so; there is no dedicated "ready to sign" screen yet.
- Card payment rows read "Card ending 1234" even on that card's own page.

## Known gaps

- Approval rules edited in Team don't yet change how the mock routes payments (the US$10k / 2-approval rule is fixed in the mock).
- Custom roles can be created but not assigned.
- The reporting currency is saved but Home totals stay in USD in the mock.
- The approvals badge counts single payments, not batches.
- The at-risk loan state appears only in previews; no seeded loan is at risk.
