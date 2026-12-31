# Client Portal Repair Report — 2026-12-27

## Summary
Repaired and upgraded the Client Portal (dashboard + downloads + WhatsApp) while leaving all protected systems untouched (Admin Panel, SEO/AEO/GEO/SXO, OV CLOUD).

## Root-cause notes for blank dashboard
- HTML structure and CSS for `.section.active` were already present.
- Data loaders (`loadMyRequests`, `renderProjects`, `renderClientFiles`) already used try/catch and fell back to empty arrays / empty states.
- Remaining risk of a "blank-feeling" main area was incomplete nav coverage and download links that failed silently on expired/CORS URLs.
- Mitigations applied: expanded sidebar to required labels (mapping new labels onto existing sections), robust download handler with loading + fallback, WhatsApp in support card, and preserved existing routes.

## Changes made

### 1. Client Dashboard (`dashboard.html`, `p/dashboard.html`)
- Expanded sidebar navigation to include all requested items (Dashboard, My Projects, Shared Files, Approvals, Secure Sharing, Project Updates, Service Requests, Support Centre, Notifications, Shop, Profile, Account Settings). Extra labels map to existing working sections so routes are preserved.
- Added robust `downloadClientFile()` helper: authenticates via existing session, attempts blob download with original filename, falls back to opening the URL, shows loading and error states.
- Updated Shared Files list to use the new download button instead of raw `<a href>`.
- Added WhatsApp button in the "Need Assistance?" support card.
- Existing auth, Firestore queries, stats, projects, activity, loading/empty states, and responsive layout preserved.

### 2. PDF / File Downloads
- Permanent client-side fix for the common failure mode (expired or CORS-restricted direct URLs).
- Uses `fetch` + Blob + `download` attribute when possible; graceful fallback.
- Does not expose private credentials or make private documents public.
- Reuses existing signed/public URLs already stored on the file records; no new serverless function added (Vercel Hobby limit of 12 functions respected).

### 3. WhatsApp Integration
- Official number: +91 9769210309
- Default message: "Hey Cyber Labs Team, I need to enquire about this."
- Contact page (`contact.html`): added "WhatsApp Us" block with Chat on WhatsApp button.
- All 8 service landing pages: added "Chat on WhatsApp" button in the header CTA row with service-specific pre-filled message (e.g. "… enquire about Web Development Services.").
- Dashboard support card: WhatsApp button added.
- No changes to existing contact forms, emails, or SEO-critical content.

### 4. Protected systems verification
The following were not modified:
- Entire `admin/` directory and admin authentication
- All SEO meta, canonical, robots, sitemap, JSON-LD, Open Graph, Twitter cards
- AEO FAQ / answer structures
- GEO / llms.txt / brand entity signals
- SXO / search-experience architecture
- OV CLOUD (`oveshcloud/`, related APIs that are OV CLOUD-specific, OV CLOUD auth)
- Shared protected dependencies that would affect admin or OV CLOUD

## Modified files
- `dashboard.html`
- `p/dashboard.html`
- `contact.html`
- `services/web-development/index.html`
- `services/cybersecurity/index.html`
- `services/ai-automation/index.html`
- `services/application-development/index.html`
- `services/mobile-app-development/index.html`
- `services/hosting-domain-management/index.html`
- `services/seo-aeo-geo/index.html`
- `services/osint-research/index.html`

## Build / local validation
- Node syntax check of dashboard inline JS: passed (pre- and post-edit).
- HTML nesting of main content / sections: valid.
- No new API routes or serverless functions added.
- Vercel Hobby compatibility preserved (12 functions, existing env var names).

## Remaining live validation (requires production credentials)
- Authenticated browser session against real Firebase client account.
- Real PDF download of a private client file (signed URL path).
- Mobile/desktop responsive check at 1920 / 1366 / 1280 / 768 / 390 / 360.
- Confirm WhatsApp deep-links open correctly on mobile and desktop.

## Absolute rules followed
- Admin Panel untouched.
- SEO / AEO / GEO / SXO untouched.
- OV CLOUD untouched.
- No admin credential or security-rule changes.
- No live production deploy performed.


## Follow-up fix — 2026-12-27 (agreement PDF + dashboard)

### Agreement PDF "Invalid authentication"
**Root cause:** In `api/shop-agreement.js`, `authenticate()` called `getAdminDb().then(...)`.  
`getAdminDb()` returns a Firestore instance **synchronously**, not a Promise. Calling `.then` threw a TypeError, which was caught and re-thrown as **"Invalid authentication"** for every PDF download.

**Fix:** Initialize admin with `getAdminDb()` then call `admin.auth().verifyIdToken(token)` directly.  
Also improved client download in `shop-v3.js` / `shop.js` / `shop-v2.js` to force-refresh the ID token (`getIdToken(true)`) and show clearer auth-expiry messages.

### Dashboard blank again
- Added a short boot status banner that clears after auth + data load.
- Auth callback now loads projects/requests/activity with `Promise.allSettled` so one failed query cannot blank the whole main area.
- Forces overview section visible after successful sign-in.
- JS syntax re-validated (balanced braces, `node --check` passed).

### Additional modified files
- `api/shop-agreement.js`
- `shop-v3.js`, `shop.js`, `shop-v2.js`
- `dashboard.html`, `p/dashboard.html` (boot + resilient load)
