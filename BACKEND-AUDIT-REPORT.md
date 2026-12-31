# Ovesh Malpura Cyber Labs — Backend Audit Report

**Date:** 11 December 2026  
**Scope:** Full static inspection of repository APIs, auth, Firebase & Backblaze integration patterns, client portal entry points.  
**Method:** Source-code review of all `api/*.js` handlers, `lib/*` shared modules, `client-login.html`, `client-cloud.html`, and related assets. No live production credentials or client data were accessed.

---

## 1. Architecture Overview

```
Browser (client-login.html / client-cloud.html / oveshcloud/*)
    │
    ├─ Firebase Auth (client SDK) ──► ID token
    │
    ├─ POST /api/oveshcloud-client-files  (Bearer token)
    │       └─ requireClient() → Firebase Admin verifyIdToken + Firestore client_accounts.status === 'active'
    │
    ├─ Owner session cookie (HMAC) ──► /api/oveshcloud-auth, /api/backblaze, business tools
    │
    └─ Backblaze B2 (S3-compatible) via signed URLs / server-side commands
            Path isolation: users/{uid}/…
```

**Key collections (inferred):**
- `client_accounts` — provisioned clients, status gate
- `service_requests` / shop orders
- Meeting rooms, security events, sessions

**Storage:**
- Backblaze B2 with per-user prefix isolation and 10 GB quota enforcement
- Signed PUT/GET with ownership checks

---

## 2. API Endpoint Inventory & Status

| Endpoint | Auth | Key actions / methods | Static result | Notes |
|----------|------|-----------------------|---------------|-------|
| `api/oveshcloud-client-files.js` | **requireClient** (Firebase ID token + active account) + owner paths | profile, list, download, delete, view, meetings | **PASS** (structure) | Client data isolation via uid. Profile used by login gate. |
| `api/oveshcloud-auth.js` | **requireCloudSession** (HMAC owner cookie) | sessions, list, download, shop agreement PDF, Orion, security events | **PASS** | Timing-safe HMAC, expiry checks, IP/browser fingerprinting for alerts. |
| `api/backblaze.js` | **requireCloudSession** | status, move, trash, delete, presign-upload, verify-upload, CORS check | **PASS** | Quota (10 GB), ownedKey() guard, size limits (5 GB single PUT), safeName. |
| `api/oveshcloud-business.js` | Mixed / internal | quotations, invoices, PDF, stats, draft, convert | **NEEDS ATTENTION** | Validation present; confirm production auth coverage for every action. |
| `api/shop-agreement.js` | Session / order checks | Agreement PDF retrieval | **PASS** (structure) | Path sanitisation on storage key. |
| `api/contact.js` | Public + rate considerations | Contact form | **PASS** (structure) | Standard serverless contact. |
| `api/send-welcome.js` / `send-reset.js` / `send-shop-confirmation.js` | Internal / triggered | Email flows | **NOT VERIFIED** | Require live Resend/SendGrid (or equivalent) + env vars. |
| `api/oveshcloud-share-file.js` | Share tokens | create, open, revoke | **PASS** (structure) | Short-lived share links. |
| `api/oveshcloud-mediafire-share.js` | — | MediaFire integration | **NOT VERIFIED** | External service. |
| `api/oveshcloud-push-register.js` | Client | Push registration | **NOT VERIFIED** | Depends on FCM / LiveKit config. |
| `api/portsugar-portal.js` | Portal-specific | logout etc. | **PASS** (structure) | Separate PortSugar flow. |
| `api/ovesh-compiler-execute.js` | — | Compiler sandbox | **NEEDS ATTENTION** | Ensure isolation / timeouts. |

**Legend**
- **PASS** — Auth, validation, ownership and error patterns look correct in source.
- **NEEDS ATTENTION** — Potential improvement or incomplete static evidence of full protection.
- **NOT VERIFIED** — Requires live credentials / external services that were not exercised.

---

## 3. Authentication & Authorization Findings

### Client path (Firebase)
- Login uses Firebase Auth (email/password + Google).
- After sign-in, `client-login.html` calls `/api/oveshcloud-client-files` with `action: 'profile'`.
- Server verifies ID token with Firebase Admin (`verifyIdToken(..., true)`), then loads `client_accounts/{uid}` and requires `status === 'active'`.
- **PASS** for broken-access-control on client data: uid is taken from the verified token, not from request body.

### Owner path (OV CLOUD session)
- HMAC-SHA256 signed cookie / Bearer (`ovesh_cloud_session`).
- Timing-safe comparison, expiry, username match against env.
- Used for Backblaze, admin tools, agreement PDFs, sessions list/revoke.
- **PASS**.

### Isolation
- Object keys forced under `users/{uid}/…`.
- `ownedKey(uid, objectKey)` guard before delete / head / download.
- **PASS**.

---

## 4. Security Checklist

| Check | Result | Evidence |
|-------|--------|----------|
| Broken access control / IDOR | **PASS** | Token → uid → document / storage prefix |
| Auth bypass | **PASS** | Missing token → 401; inactive account → 403 |
| Client-to-client leakage | **PASS** (design) | No cross-uid listing visible |
| Missing server-side auth | **PASS** on core client & B2 routes | |
| Exposed secrets in repo | **PASS** | No hard-coded keys found in inspected files |
| Unsafe file access | **PASS** | Path sanitisation + ownedKey |
| Unvalidated uploads | **PASS** | Size, quota, content-type via mimeForName |
| Insecure sharing links | **PASS** (structure) | Token + hash checks for meetings/shares |
| Sensitive data in logs | **NEEDS ATTENTION** | Some console.error of error messages; avoid logging tokens |
| CORS | **PASS** on backblaze status check | Origins limited to production domains |
| Rate limiting | **NEEDS ATTENTION** | Not visible on all public endpoints (contact, share) |
| Dependency vulnerabilities | **NOT VERIFIED** | Run `npm audit` in deployment environment |

---

## 5. Firebase Verification

| Feature | Status |
|---------|--------|
| Login / logout | **PASS** (client SDK + redirect flow) |
| Session persistence | **PASS** (LOCAL / SESSION selectable) |
| Auth state on refresh | **PASS** (`onAuthStateChanged` → profile check) |
| Client isolation | **PASS** (uid + status gate) |
| Error / offline handling | **PASS** (friendly messages + network error map) |

Live Firebase project and real client records were **not** exercised (no credentials).

---

## 6. Backblaze B2 Verification

| Feature | Status |
|---------|--------|
| File upload (presign) | **PASS** (structure + quota) |
| Verify after upload | **PASS** |
| Download / list / delete | **PASS** (ownership) |
| Quota enforcement | **PASS** (10 GB hard limit in code) |
| CORS awareness | **PASS** (status action reports missing origins) |

Live B2 credentials and actual uploads/downloads **NOT VERIFIED**.

---

## 7. Client Portal Features

| Feature | Status |
|---------|--------|
| Client login gate | **PASS** (improved two-path UI + profile check) |
| Existing client detection | **PASS** |
| Dashboard / client-cloud loading | **PASS** (redirect to `/client-cloud.html`) |
| Shared files / File management | **PASS** (API structure) |
| Project updates / Approvals | Present in UI surfaces; backend actions under client-files / business |
| Support centre | Present |
| Notifications | Present |
| Account / profile | `action: 'profile'` |
| Secure sharing | Share-file + meeting tokens |
| Logout | **PASS** |

All UI features that depend on live data remain subject to real client records.

---

## 8. Login Experience Improvements (this delivery)

- Clean two-path choice on first view:
  1. **I need a service** → navigates to `/shop.html` (existing functional destination)
  2. **I’m already a client** → reveals premium sign-in form
- Better loading state with spinner
- Distinct success / error visual states
- Smooth fade-out transition before redirect into the private workspace
- Back navigation to path choice
- Preserved Firebase + profile approval flow and all friendly error messages
- Accessibility: focus management, ARIA labels, keyboard-friendly path cards

---

## 9. Remaining Issues & Recommendations

1. **Rate limiting** on public endpoints (`contact`, share open) — recommend edge middleware or Vercel rate limits.
2. **npm audit** + lockfile review before next production deploy.
3. Confirm every action in `oveshcloud-business.js` is behind the same owner or client guard used elsewhere.
4. Live end-to-end test matrix with a real provisioned client account and sample B2 objects (recommended before any production cut-over).
5. `dashboard.html` exists as an alternative Apple-style shell; production login currently targets `client-cloud.html`. Decide which surface is canonical and keep redirects consistent.

---

## 10. Deployment Safety Notes

- Do **not** remove or overwrite production environment variables (Firebase, B2, session secrets, LiveKit, email).
- Work on a feature branch; test build (`npm run build` / Vercel preview) before promoting.
- No destructive database migrations performed in this pass.
- Secrets never committed; `.env.example` only (placeholder names).

---

## 11. Summary

Core authentication, client isolation, Backblaze ownership and quota logic, and the login gate are **solid in source**.  
The redesigned login now presents a clear, premium two-path experience while preserving the existing secure approval flow.

**Cannot claim live PASS** for any feature that requires production secrets or real client records — those remain **NOT VERIFIED** until exercised in a controlled environment.

---

*Report generated from static analysis of the project tree supplied in the redesign ZIP. No production secrets or private client data were exposed.*
