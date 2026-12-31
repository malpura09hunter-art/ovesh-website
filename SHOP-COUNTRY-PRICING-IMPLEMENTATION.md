# Shop Country-Wise Pricing — Implementation Notes

## What changed

- Kept the existing Shop catalogue and all 18 service listings.
- Added a country/region selector for India, United States, United Kingdom, Canada, Australia, and Other countries.
- Added country-specific starting prices in INR, USD, GBP, CAD, and AUD.
- The default country is detected using Vercel's `x-vercel-ip-country` request header through the new `/api/shop-country` endpoint. If the header is unavailable, browser language/time-zone settings provide a fallback. Visitors can change the country manually; their choice is saved in local storage.
- Changing the country refreshes product prices and reprices any items already in the cart. The server endpoint returns only a two-letter country code; it does not store or return the visitor's IP address.
- Cart totals, checkout summaries, service-request line items, and the submitted request include the selected currency/country.
- Added clear wording that prices are estimates and the final quotation may be lower or higher depending on the reviewed requirements, scope, complexity, features, integrations, and timeline.
- Kept the existing Firebase service-request workflow, authentication requirement, Client Service Agreement, and confirmation endpoints.

## Starting price matrix

| Service | India (INR) | USA / Other (USD) |
|---|---:|---:|
| Cloud Security | ₹24,999+ | $349+ |
| Penetration Testing | ₹44,999+ | $649+ |
| Vulnerability Assessment | ₹14,999+ | $199+ |
| Security Consulting | ₹4,999/session | $79/session |
| Security Audits | ₹24,999+ | $349+ |
| Secure Website Development | ₹35,000+ | $499+ |
| AI Development | ₹59,999+ | $899+ |
| SEO Optimization Services | ₹14,999/month | $249/month |
| AI Automation | ₹34,999+ | $499+ |
| Website Security | ₹11,999+ | $169+ |
| OSINT Solutions | ₹17,999+ | $249+ |
| Digital Investigation | ₹24,999+ | $349+ |
| API Security | ₹24,999+ | $349+ |
| Custom Software Development | ₹74,999+ | $1,099+ |
| AI Assistant | ₹17,999+ | $249+ |
| Premium Business Website | ₹50,000+ | $699+ |
| Website Security Review | ₹11,999+ | $169+ |
| Business Automation System | ₹39,999+ | $549+ |

GBP, CAD, and AUD starting prices are market-specific equivalents derived from the USD price using the configured market multipliers. They are not live exchange-rate conversions. Review and adjust them commercially before launch if needed.

## Firebase behavior

Published Firestore products continue to supply the live product descriptions, features, and catalogue data. For the existing 18 products, the Shop matches published records by document ID, slug, or service name and applies the regional starting-price matrix at display/cart time. No Firestore records are written or modified by this change.

## Deployment and verification

1. Upload this ZIP to the existing `pre-deployment-testing` branch (or extract and commit the changed files there).
2. Let Vercel create a Preview deployment.
3. Test the Shop country selector, every service price, cart repricing, checkout summary, and a test service request.
4. Verify the saved `service_requests` document contains the expected `country`, `currency`, `items`, `estimatedTotal`, and `pricingNote`.
5. Only after Preview checks pass, merge/deploy to Production.

No environment variables were added, removed, or changed. This package does not deploy itself and does not modify the live Firebase catalogue.
