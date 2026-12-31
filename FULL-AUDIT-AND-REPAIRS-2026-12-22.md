# Full Static Audit and Repair Report — 22 December 2026

## Scope

Audited the supplied website ZIP as a local codebase, including the public website, Client Portal, admin console, OV CLOUD frontend, 12 Vercel API functions, Firebase configuration/rules files, route rewrites, sitemap, and local asset references.

This is a static code/configuration audit. It does not prove that production Firebase rules, Vercel environment variables, SMTP, Backblaze, LiveKit, Groq, Firebase Auth providers, or deployed routes match this ZIP.

## Repairs made in this package

1. **Password reset completion:** the reset page called `/api/complete-reset`, but no endpoint existed. Added a `complete` mode to the existing `/api/send-reset` function and rewrote `/api/complete-reset` to it, avoiding an additional Vercel function. The completion flow validates the token, expiry, single-use state and password length, consumes the token transactionally, then updates the Firebase Auth password.
2. **Password-reset abuse controls:** added per-email and per-IP reset request limits using hashed identifiers and Firestore transactions. The response does not reveal whether an email address belongs to an account.
3. **Agreement ownership:** changed agreement signing, PDF generation and stored-PDF retrieval to deny requests when the saved order has no owner UID or the UID does not match the authenticated user.
4. **Email endpoint protection:** the generic welcome-email action now requires an admin Firebase ID token. The login-alert action now sends only to the verified token's email rather than accepting an arbitrary recipient from the request body.
5. **OV CLOUD owner login protection:** added a server-side per-IP failed-login limit (8 failures per 15 minutes) to the owner login endpoint. Rate-limit storage uses a hashed IP identifier.
6. **Client Portal Firestore rules candidate:** added explicit owner/admin rules for `serviceRequests`, `clientMessages`, `clientFiles`, `clientProjects`, `invoices`, `shopAgreements`, and `agreements`. Kept public portfolio documents in `projects` readable while restricting documents containing `clientUid` to that client and admins. Kept legacy `service_requests` separate from the dashboard's camelCase `serviceRequests` collection.
7. **OV CLOUD College Firestore access:** added UID-scoped rules for the `college_*`, `collegeFiles`, and `college_activity` collections. Updated the OV CLOUD dashboard's bulk College reads to filter by the current Firebase UID, rather than requesting unfiltered collections.
8. **Admin navigation:** fixed the admin dashboard's logo, access-denied and logout links, which pointed to nonexistent relative paths.
9. **Missing script request:** removed a dynamic loader for `/oveshcloud/hero-security.js`, which is not present in this package and caused a 404 request.
10. **Vercel route cleanup:** pointed `/oveshcloud/dashboard` and `/oveshcloud/workspace` to the existing OV CLOUD app entry point. Removed legacy Vitamin Serum and birthday-edition rewrites whose target files are absent from this package.
11. **Canonical host consistency:** changed stale Vercel-preview URLs in OV CLOUD metadata, password/welcome email fallbacks, and push-notification links to `https://oveshmalpura.tech`.

## Static verification results

- 73 JavaScript files passed `node --check`.
- 44 executable inline HTML scripts passed syntax parsing, including the ES module script.
- 59 HTML files scanned for local `src` and `href` references. Remaining `/ovesh/login` references are intentionally handled by Vercel rewrites; template-generated download URLs are not static paths.
- 25 sitemap URLs checked against local files; no missing sitemap targets.
- `vercel.json` parsed as valid JSON; 43 rewrites remain.
- 12 API function files remain. The package is already at the 12-function count previously identified for the Vercel Hobby project, so new API capabilities should continue to reuse existing function files or be implemented without adding functions.
- No `.env`, service-account JSON, PEM, or obvious private-key file was found in the archive. The Firebase web API key in `firebase-config.js` is a client configuration value, not a service-account secret; it must still be restricted appropriately in Google Cloud/Firebase settings.

## Important remaining items — not safe to claim as fixed

### 1. Production Firestore rules are unknown

The ZIP has no `firebase.json` deployment mapping. The rules files are local artifacts and may not be the rules currently deployed in Firebase. Back up and inspect the active production rules before deploying the candidate rules in `admin/firestore.rules` (also copied to `admin/oveshcloud.rules`). Confirm real document fields and test both a client account and an admin account. Do not assume this package has changed production Firebase.

### 2. OV CLOUD College Firebase Storage authentication mismatch

The College frontend uploads to Firebase Storage paths of the form `college/{firebaseUid}/...`. The included `admin/oveshcloud.storage.rules` only permits `/oveshcloud/{uid}/...` and additionally requires an `admins/{uid}` Firestore document. The frontend currently signs in anonymously with Firebase Auth, so that anonymous UID will not normally have an admin document. If this rules file is the deployed Storage ruleset, College uploads will be denied. Simply allowing every anonymous user to upload would expose the project to storage-abuse costs. The secure fix is a stable owner Firebase identity/custom-token bridge or moving College uploads to a server-authorized storage flow. This needs the actual Firebase owner UID/auth setup before implementation.

### 3. Anonymous College identity is not durable across devices

OV CLOUD's `connectFirebase()` signs in anonymously. Its College records are scoped to that anonymous UID. Clearing browser data or using another browser/device can create a different UID and make old College records appear missing. A stable owner identity is needed for reliable cross-device continuity.

### 4. Public contact form still needs rate limiting

`api/contact.js` validates and escapes submitted content and sends to a fixed company mailbox, but it has no effective server-side rate limiter. Its source comment explicitly notes that an in-memory limiter is weak on serverless. Add a Vercel WAF/managed rate limit or a durable shared limiter before broad promotion.

### 5. Firestore composite indexes and provider settings need live checks

The College UI has multi-field queries (for example `collegeFiles` by `userId` and `entityId`, and practicals by `userId` and `subjectId`). No `firestore.indexes.json` is included. Test these queries and create any required composite indexes in the actual project. Also verify that Firebase Anonymous Authentication is enabled if retaining the current College auth flow.

### 6. Integrations and deployment are not end-to-end tested

The ZIP cannot verify production values for Firebase Admin, Zoho SMTP, Backblaze B2, LiveKit, Groq, Google Drive or VAPID. No authenticated production tests or actual email/file/video transaction tests were performed. Do not treat syntax checks as proof that those integrations work.

### 7. Dependency reproducibility/security scan

`package.json` declares semver ranges but no lockfile or test scripts are included. An online dependency vulnerability audit was not performed in this environment. Generate and review a lockfile and run the dependency audit in the project's normal build environment before production deployment.

## Deployment caution

No production deployment was made. No live Firebase rules were changed. Preview this ZIP first, run authenticated tests for the Client Portal and OV CLOUD separately, verify Firestore/Storage rules and indexes, then deploy only after the remaining blockers above are resolved.
