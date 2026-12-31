# Ovesh Malpura Cyber Labs — Website Improvements (Shop + Contact + Design)

## Summary

Premium Apple-inspired design system applied, functional Shop restored with live catalogue, and Contact page upgraded to a real business form.

## Shop (most important)

- Restored the full functional `shop.html` + `shop.css` + `shop-v3.js` from the production architecture.
- `shop-v3.js` loads published products from Firestore (`shop_products` where status == Published) and falls back to a complete real catalogue matching the live site (Cloud Security, Penetration Testing, Vulnerability Assessment, Secure Website Development, AI Development, SEO, OSINT, etc. with real “From ₹…” pricing).
- Cart, quantity, totals, agreement flow, checkout → `service_requests`, confirmation email behaviour all preserved.
- No invented products or prices.

## Contact

- Full premium contact form: name, business email, company, phone, enquiry type, service of interest, budget, timeline, message, privacy consent.
- Client-side validation + accessible labels.
- Posts to new `/api/contact` serverless endpoint (Zoho SMTP via existing `ZOHO_USER` / `ZOHO_APP_PASSWORD` env vars).
- Confirmation email to the visitor + notification to the company.
- Graceful mailto fallback if the API is unavailable.
- Official emails retained.
- Verified social: LinkedIn only (https://www.linkedin.com/in/ovesh-malpura/).

## Design

- Apple DESIGN.md tokens applied (`css/design-tokens.css`).
- Black global nav, Action Blue CTAs, SF Pro / Inter stack, parchment surfaces.
- Consistent public marketing pages.

## SEO preserved

- Canonicals, Open Graph, Twitter cards, JSON-LD (Organization / Person / WebSite) left intact on shop and contact.
- No domain change, no competing pages, no OV CLOUD in public SEO.

## Backend / security

- No secrets exposed in frontend.
- Existing Firebase, OV Cloud, admin, client portal, shop order flow untouched.
- New endpoint uses the same env-based Zoho pattern as `send-welcome.js` / `send-shop-confirmation.js`.

## Env vars required for contact form

- `ZOHO_USER`
- `ZOHO_APP_PASSWORD`
- Optional: `ZOHO_SMTP_HOST`, `CONTACT_TO`

## Testing checklist before deploy

1. Shop loads products (Firestore or fallback).
2. Search + category filters work.
3. Add to cart → totals correct.
4. Checkout + agreement still submit to Firestore.
5. Contact form validates and hits `/api/contact`.
6. LinkedIn opens the real profile.
7. Mobile nav and forms usable.
8. Existing login / client portal / OV Cloud unaffected.

## Files changed / added

- `css/design-tokens.css` (Apple tokens)
- `css/main.css` (nav dark style)
- `shop.html`, `shop.css` (restored functional shop)
- `contact.html` (full form)
- `api/contact.js` (new)
- `DESIGN.md`, `README-APPLE-REDESIGN.md`, `README-IMPROVEMENTS.md`

## Round 2 — Full improvement pass (ALL)

### Homepage
- Stronger business-first hero: “Build. Automate. Secure.”
- Clear dual CTAs (Discuss a project / View services)
- Services overview with links into Shop
- “How we work” process section (Discovery → Scope → Agreement → Delivery)
- Founder strip + final conversion CTA
- Consistent multi-column footer with LinkedIn

### Shop visual unification
- Replaced neon-green cyber palette with Apple-inspired dark system:
  - Black / near-black backgrounds
  - Soft white text
  - Action Blue (#0066cc / #2997ff) as primary accent
- Kept full functional cart, filters, Firebase load + real fallback catalogue

### Services
- Aligned with design system
- Added How we work process
- Strong CTAs to Shop and Contact
- Consistent footer

### Performance notes applied
- Hero image uses fetchpriority="high" + decoding="async"
- Secondary images use loading="lazy"
- Fonts preconnect
- No new heavy frameworks

### Still recommended after deploy
- Compress large PNG/JPG assets (founder photo, banners) with proper responsive sizes
- Run Lighthouse mobile audit on Homepage + Shop
- Confirm Zoho env vars for /api/contact
- Test full shop checkout + agreement flow on production
