# Original product brief (founder)

The founder's own words, from which `DESIGN_BRIEF.md` was written. Kept here so engineering can see the source intent. Lightly corrected for spelling only.

Businesses, after doing KYC and creating an account with us, can do the following:

1. Have crypto wallets in which they can hold their assets. We will do Aptos and Ethereum.
2. Get named virtual accounts in various jurisdictions.
3. Send money from one of their virtual accounts to another.
4. Send money to any other business or individual (employees, contractors, etc.).
5. Use the prepaid crypto card.
6. Get various forms of yield.
7. Get a loan against their assets.
8. Pay by scanning a QR code in jurisdictions where it works.
9. Add members from their team and give them various access levels.
10. Trade spot and perps of crypto and of stocks, bonds and commodities.

All these services will be provided through our API integrations with various partners.

Login can be via Google or a few other methods such as Privy, passkey, 2FA, etc.

This will be a web app optimised for both desktop and mobile.

## What this means for the build

- Every feature is backed by a partner API. Expect partner-specific limits, states and failure modes; the design's status chips, timelines and error patterns are meant to absorb these without new UI.
- Authentication may be provided by Privy (Google, passkey, email code, 2FA). The sign-in screens should be designed so they can sit on top of Privy's SDK, not its hosted UI, to keep the brand.
