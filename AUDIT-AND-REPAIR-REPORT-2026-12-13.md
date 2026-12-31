# Ovesh Malpura Cyber Labs — Website Audit & Repair Report

**Date:** 2026-12-13  
**Project:** oveshmalpura.tech (Vercel Hobby + Firebase + Backblaze)  
**Scope:** Existing production site inspection, targeted repair, and validation. No production deployment performed.

---

## 1. Changed files

| File | Change summary |
|------|----------------|
| `client-login.html` | Decoupled Client Portal login from OV CLOUD `client_accounts`. Portal access now follows Firebase Auth success. OV CLOUD path shown only when provisioned. Route "Open client portal" → `dashboard.html`. Added Forgot Password link. |
| `client-reset-password.html` | Rebranded to Client Portal (title/branding). Firebase password-reset flow preserved. |
| `shop-v3.js` | Dual email: account email + optional checkout contact email. Agreement version 1.1. Hardened PDF download (rewrite fallback + error messaging). Request still saved if email fails. |
| `api/send-shop-confirmation.js` | Accepts agreement versions 1.0 and 1.1. Sends customer confirmation to authenticated + distinct contact emails (deduplicated). Records recipients on the request. |
| `api/shop-agreement.js` | Restructured Client Service Agreement clauses to v1.1 (13 sections). PDF metadata version updated. |
| `shop.html` | Agreement HTML restructured to Version 1.1 (checkout + modal). Mandatory checkbox preserved. |
| `p/dashboard.html` | Added Client Portal dashboard path (copy of root `dashboard.html`) for `/p/dashboard` access. |
| `vercel.json` | Added rewrites for `/p/dashboard`, `/p/dashboard/`, `/p/dashboard.html`. JSON validated. Still 12 API functions. |

No secrets, `.env`, or service-account files were added to the tree.

---

## 2. Bug report — root causes and fixes

### 2.1 Client Portal login: “Signed in, but we could not confirm client access”

**Root cause:** After Firebase sign-in, `client-login.html` called `/api/oveshcloud-client-files` with `action: 'profile'`. That API uses `requireClient()`, which requires an active document in Firestore `client_accounts/{uid}`. Clients without an OV CLOUD provisioned account received 403 / errors and were blocked from the Client Portal even though Firebase Auth succeeded.

**Fix:** Client Portal access is gated only by a valid Firebase Auth session. The OV CLOUD profile probe is optional and only controls whether the “Open OV CLOUD” path is shown. “Open client portal” navigates to `dashboard.html`.

### 2.2 Client Portal vs OV CLOUD coupling / navigation

**Root cause:** After sign-in, “Open client portal” redirected to `client-cloud.html` (OV CLOUD), not the Client Portal dashboard. Login also required OV CLOUD authorization.

**Fix:** Portal → `dashboard.html`. OV CLOUD remains at `client-cloud.html` / `oveshcloud/` and is offered only when `client_accounts` is active. Systems remain separate.

### 2.3 Forgot Password missing on Client Portal login

**Root cause:** No visible Forgot Password control on `client-login.html` despite `client-reset-password.html` existing.

**Fix:** Added “Forgot password?” link to `client-reset-password.html`. Reset uses Firebase `sendPasswordResetEmail` with return URL to `client-login.html`. Generic success messaging retained.

### 2.4 Shop emails not sent to both account and checkout emails

**Root cause:** Checkout overwrote the form email with the authenticated account email and the API only sent to `user.email`.

**Fix:** Checkout keeps the contact email the user entered; payload includes `accountEmail` and `contactEmail`. API builds a deduplicated recipient set and sends one confirmation to all of them. Request is still persisted if SMTP fails.

### 2.5 Agreement PDF download appeared to do nothing

**Root cause:** Client only called `/api/shop-agreement?orderId=…`. Failures were only `console.error` with no user feedback. Empty/failed responses were easy to miss.

**Fix:** Try `/api/shop-agreement-pdf` then fall back to `/api/shop-agreement`. Validate blob size. Surface errors via `alert`. Re-enable the button after success or failure.

### 2.6 Client Service Agreement structure

**Root cause:** Mixed, short clauses; scope/approval/change control not clearly separated; version 1.0 only.

**Fix:** Restructured to Version 1.1 (13 sections) in Shop HTML and PDF `GENERAL` clauses, including explicit distinction between initial acceptance, quotation approval, and change approval. Checkbox text remains: “I have read and agree to the Client Service Agreement & Project Terms.”

---

## 3. Serverless architecture & Vercel Hobby compatibility

- **API functions:** 12 files under `api/` (Hobby-safe; no new functions added).
- **Rewrites:** Existing shop-agreement / verify-reset-token / oveshcloud-client-admin routes preserved; `/p/dashboard` added.
- **Dependencies:** `firebase-admin`, `nodemailer`, `@aws-sdk/*`, `pdfkit`, `livekit-server-sdk` (package.json unchanged in structure).
- **Syntax:** All `api/*.js` and `lib/*.js` pass `node --check` after repairs.
- **Secrets:** Not present in ZIP. Runtime still expects existing Vercel env vars (see section 10).

---

## 4. Client Portal vs OV CLOUD separation

| System | Entry | Auth gate | Data |
|--------|-------|-----------|------|
| **Client Portal** | `client-login.html` → `dashboard.html` / `p/dashboard.html` | Firebase Auth only | `service_requests` / portal UI data scoped by `clientUid` |
| **OV CLOUD** | `client-cloud.html`, `oveshcloud/` | Firebase + active `client_accounts/{uid}` | Backblaze + OV CLOUD collections |

Client Portal no longer requires `client_accounts`. OV CLOUD authorization is unchanged for cloud file APIs.

---

## 5. Shop email delivery report

- Authenticated identity email is taken from the verified ID token / Firebase user.
- Optional checkout email is validated and included when distinct.
- Deduplication when addresses match.
- Owner notification remains separate (`SHOP_ENQUIRY_TO` / default team inbox).
- Request document is written **before** email; email failure does not roll back the request.
- Response distinguishes customer welcome accepted vs owner notification accepted; does not claim final mailbox delivery beyond provider accept.

**Not tested live:** Real SMTP sends (no credentials in this environment; no real customer emails).

---

## 6. Client Service Agreement restructuring report

Version **1.1** (effective 2026-12-13) covers:

1. Parties and Agreement  
2. Purpose and Scope of Services  
3. Project Requirements and Scope Changes  
4. Pricing and Payment  
5. Delivery and Timelines  
6. Third-Party Services and Expenses  
7. Ownership and Intellectual Property  
8. Security and Acceptable Use  
9. Cancellation, Refunds and Rescheduling  
10. Support and Maintenance  
11. Confidentiality  
12. Project Approval and Change Authorisation  
13. Agreement Acceptance  

Same content surfaces in Shop HTML (checkout + modal) and PDF generator. This is **not** legal advice; professional legal review is recommended before production reliance.

---

## 7. PDF generation & download test report

| Check | Result |
|-------|--------|
| `shop-agreement.js` syntax | Passed |
| Route rewrites present | Passed (`/api/shop-agreement-pdf`, `/api/sign-shop-agreement`, `/api/store-shop-agreement`) |
| Content-Type / Disposition in code | Present (`application/pdf`, attachment filename) |
| Client download UX | Improved (fallback URL, blob size check, user-visible error) |
| Live PDF generation against Firebase/B2 | **Not tested** (requires credentials + live request) |

---

## 8. Security audit (practical)

**Preserved / intact**

- Firebase ID token verification on shop email and agreement routes.
- Request ownership checks (`uid` / `userId` vs authenticated localId).
- OV CLOUD `requireClient` / `requireOwner` for cloud APIs.
- No private keys or `.env` in the returned archive.

**Fixed / improved**

- Client Portal no longer incorrectly blocked by OV CLOUD provisioning (authorization model clarified, not weakened for OV CLOUD itself).

**Recommendations (not fully automated here)**

- Confirm Firestore security rules deny cross-client reads on `service_requests` and portal collections.
- Rate-limit sensitive auth/email endpoints at the edge if abuse appears.
- Keep Backblaze keys only in Vercel env; never in client JS.

**Not tested:** Live Firestore rules evaluation, CORS abuse cases, or production token forgery attempts.

---

## 9. SEO / AEO / GEO preservation

- Canonical URLs, existing report files, `llms.txt`, `sitemap.xml`, `robots.txt`, and brand naming (“Ovesh Malpura Cyber Labs” / personal identity) were not rewritten.
- No intentional SEO metadata removals.
- Client reset page remains `noindex`.

---

## 10. Environment variable names only (no values)

Typical names referenced by the codebase (ensure set in Vercel for Preview/Production as appropriate):

- `FIREBASE_SERVICE_ACCOUNT_B64`
- `FIREBASE_WEB_API_KEY`
- `ZOHO_USER`, `ZOHO_APP_PASSWORD`, `ZOHO_SMTP_HOST`, `ZOHO_SMTP_PORT`, `ZOHO_SMTP_SECURE`
- `SHOP_ENQUIRY_TO`, `SITE_URL`
- `B2_ENDPOINT`, `B2_REGION`, `B2_BUCKET`, `B2_KEY_ID`, `B2_APPLICATION_KEY`
- `OVESH_CLOUD_SESSION_SECRET` / `OVESH_CLOUD_PASSWORD`, `OVESH_CLOUD_USERNAME`
- LiveKit-related vars if meetings are used (`LIVEKIT_URL`, API key/secret)

Never commit values.

---

## 11. Testing results

| Item | Status |
|------|--------|
| `vercel.json` JSON validation | **Passed** |
| API/lib JS syntax (`node --check`) | **Passed** (after shop-agreement quote fix) |
| Serverless function count = 12 | **Passed** |
| Client login decoupling (code path review) | **Passed** (static) |
| Forgot Password link present | **Passed** (static) |
| Dual-email logic (code path review) | **Passed** (static) |
| Agreement v1.1 in HTML + PDF clauses | **Passed** (static) |
| PDF download client hardening | **Passed** (static) |
| Live Firebase Auth / Firestore | **Requires live environment** |
| Real email send | **Not tested** (no credentials; policy) |
| Browser E2E Client Portal / Shop | **Requires browser + Preview deploy** |
| OV CLOUD regression (files, shares, quotas) | **Not fully retested in this pass** — code paths left intact |

---

## 12. Local validation instructions

```bash
unzip ovesh-website-repaired-2026-12-13.zip -d ovesh-site
cd ovesh-site
node --check api/*.js lib/*.js
python3 -c "import json; json.load(open('vercel.json')); print('ok')"
# Optional static server for frontend only (APIs need Vercel):
npx serve .
# Open http://localhost:3000/client-login.html and http://localhost:3000/shop.html
```

---

## 13. Preview deployment instructions (do **not** use production)

```bash
# From the repaired project root, with Vercel CLI logged in and project linked:
vercel            # creates a Preview deployment
# or explicitly:
vercel --env preview

# Do NOT run: vercel --prod
```

Test on the Preview URL:

1. Client sign-in → should reach ready view without OV CLOUD provisioning.  
2. Open Client Portal → `dashboard.html` / `/p/dashboard`.  
3. Forgot password link → reset page.  
4. Shop checkout with different contact email (if possible in a test account).  
5. Agreement PDF download after submit.  
6. OV CLOUD login path still requires provisioned `client_accounts`.

Only promote to Production after Preview sign-off.

---

## 14. Final acceptance checklist (status)

| Criterion | Status |
|-----------|--------|
| Original site preserved (no full redesign) | Yes |
| 12 API functions / Hobby compatible | Yes |
| No broken imports introduced | Yes (syntax-checked) |
| Client Portal auth corrected | Yes (code) |
| `/p/dashboard.html` available | Yes |
| Client Portal Forgot Password visible | Yes |
| Client Portal ≠ OV CLOUD | Yes |
| Shop dual-email routing | Yes (code) |
| Request kept if email fails | Yes (existing + preserved) |
| Agreement PDF download hardened | Yes |
| Agreement restructured v1.1 | Yes |
| Mandatory agreement checkbox | Yes (existing) |
| Initial acceptance ≠ quotation approval (wording) | Yes |
| No secrets in ZIP | Yes |
| SEO work preserved | Yes (no intentional removals) |
| No fabricated live test results | Yes |
| No Production deploy | Yes |

**Still required from you:** Preview deploy, live Firebase/SMTP verification, and professional legal review of Agreement 1.1.
