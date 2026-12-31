# Additional Static Audit — 2026-12-22

## Fixed in this package

1. `dashboard.html` and `p/dashboard.html`: unauthenticated users are now sent to the Client Portal login (`/client-access.html`), not the separate OV CLOUD login (`/client-login.html`).
2. `dashboard.html` and `p/dashboard.html`: successful logout returns to `/client-access.html`; if sign-out fails, the page no longer redirects while the session may still be active.
3. `ai-identity.html`: the public “Client Access” navigation now links to `/client-access.html`.
4. `compiler.html`: fixed a missing statement separator in `renderFiles()` that caused a JavaScript syntax error and prevented the compiler's inline script from parsing.

## Additional findings requiring environment / schema verification

### High priority — Firestore rules do not match the Client Portal's collection names and fields

The dashboard reads/writes camelCase collections including `serviceRequests`, `clientMessages`, `clientFiles`, `clientProjects`, and `invoices`, and queries project records by `clientUid`. The included `admin/firestore.rules` instead defines `service_requests` using a `uid` field, has no explicit rules for several of those camelCase collections, and currently allows public reads of all documents in `projects` (`allow read: if true`). If this rules file is deployed, some Client Portal actions will be denied and project documents may be publicly readable. The actual deployed Firebase rules must be checked before changing them, because this ZIP does not include a `firebase.json` deployment mapping and the file is under `admin/`.

### Not verified from ZIP alone

- Live Firebase Authentication providers and authorized domains.
- Actual deployed Firestore rules and indexes.
- Existing production documents and their exact schema.
- Vercel environment variables and function runtime behaviour.
- Email delivery, Backblaze storage, and end-to-end client workflows.

## Static checks

- 73 external JavaScript files passed `node --check`.
- 44 executable inline HTML scripts were checked; after the compiler fix, all parse successfully.
- 528 local HTML asset/link references were scanned. 11 were flagged; most are dynamic download URLs or Vercel rewrite-backed routes, while admin-relative links need route-level review.
- Vercel configuration parsed as valid JSON.

This report distinguishes local static findings from live production verification. No production deployment or Firebase rule changes were made.

### Compiler syntax repair detail

The compiler page contained two parse errors in its inline script: a missing statement separator after the file-list loop and an extra closing brace in the Monaco editor options call. Both were corrected, and all executable inline scripts now pass Node syntax parsing.
