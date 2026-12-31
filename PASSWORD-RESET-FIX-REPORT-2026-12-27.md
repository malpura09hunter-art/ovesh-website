# Password Reset Fix Report — 2026-12-27

## Objectives completed
1. Permanently fix Client Portal Forgot Password / Reset Password validation failure.
2. Ship a new dedicated Reset Password page matching the current Cyber Labs Client Portal theme.
3. Point production reset emails at that page on `https://oveshmalpura.tech`.

## Actual root cause
The email pipeline already used a **first-party** token system (`crypto.randomBytes` → SHA-256 hash in Firestore `passwordResetTokens` → Zoho SMTP).

The failure mode users saw (`This password reset link is invalid. Please request a new password reset link.`) is the **frontend invalid state** after `/api/verify-reset-token` returns `{ valid: false, reason: 'invalid' }`.

Contributing factors identified in the shipped code:

1. **Theme / page mismatch**  
   Emails linked to `reset-password.html`, a dark neon “matrix” page that did not match the current Client Portal (Apple-style light UI used by `client-forgot-password.html` / `client-access.html`). A separate `client-reset-password.html` still used **Firebase `oobCode`** APIs, which cannot validate first-party tokens.

2. **Token handling edge cases**  
   Token was not aggressively normalized on the server (decode / strip whitespace / hex check). Some email clients can introduce encoding or whitespace; any hash mismatch yields `invalid` with no recovery.

3. **Token consumption order**  
   The complete handler marked the token `used` **before** `auth().updateUser()`. A rejected password (weak password, etc.) burned a still-valid link, forcing a new email for a recoverable error.

4. **Not the cause**  
   Email delivery was already working. Admin Panel, OV CLOUD, SEO/AEO/GEO/SXO, and client registration/login were not involved.

## Fixes applied

### Backend (`api/send-reset.js`)
- Reset email URL now points to:  
  `https://oveshmalpura.tech/client-reset-password.html?token=…`  
  (token passed through `encodeURIComponent`).
- Verify + complete normalize token: `decodeURIComponent`, strip whitespace/quotes, require hex length 16–256.
- Complete flow: validate token → `updateUser` password → then mark token used (transactional mark). Weak password no longer consumes the link.

### Frontend
- **New / rewritten** `client-reset-password.html`  
  Matches `client-forgot-password.html` design (Inter, `#f5f5f7`, `#1d1d1f` primary button, blue links, same topbar/card).  
  States: loading, invalid/expired/used, form (show/hide, strength, confirm), success.  
  Calls `/api/verify-reset-token` and `/api/complete-reset` with `mode` + `token`.
- **`reset-password.html`**  
  Reduced to a compatibility redirect that preserves the query string and sends users to `client-reset-password.html` (covers older emails still pointing at the old path).

### Unchanged (locked)
- Admin Panel and admin auth  
- OV CLOUD and its auth  
- Client registration / login / dashboard (except password after successful reset)  
- SEO / AEO / GEO / SXO, sitemaps, metadata  
- Zoho SMTP configuration and env var names  
- Vercel rewrites: `/api/verify-reset-token` and `/api/complete-reset` → `/api/send-reset`

## New route
- Primary: `/client-reset-password.html?token=<64-hex>`  
- Legacy: `/reset-password.html?token=…` → redirects to primary  

## Environment requirements (unchanged names)
- `FIREBASE_SERVICE_ACCOUNT_B64` or `FIREBASE_SERVICE_ACCOUNT_JSON` / `FIREBASE_ADMIN_CREDENTIALS` or `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` + `FIREBASE_PROJECT_ID`
- `ZOHO_USER`, `ZOHO_APP_PASSWORD`  
- Optional: `ZOHO_SMTP_HOST`, `ZOHO_SMTP_PORT`, `ZOHO_SMTP_SECURE`

## Testing performed in this environment
- Node syntax check: `api/send-reset.js` passes.
- Static review of verify/complete/email link paths.
- Design parity check against `client-forgot-password.html` tokens/CSS.

## Not tested here (requires production credentials / deploy)
- Live Zoho delivery of a new email.
- Live Firestore write/read of `passwordResetTokens`.
- Live `auth().updateUser` + subsequent Client Portal login with the new password.
- Mobile/desktop visual QA on production CDN.

## Deployment notes
Deploy the full site ZIP to the existing Vercel project. Do not change env vars or domain settings. After deploy, request a **new** reset email (old tokens remain valid until expiry if still unused; old links to `reset-password.html` still work via redirect).

## Remaining limitations
- Concurrent double-submit race is minimized but not fully serialized with password change (acceptable for single-use reset).
- Rate limits remain 3 per email / 10 per IP per 30 minutes.
- Token TTL remains 30 minutes.
