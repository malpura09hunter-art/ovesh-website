# Ovesh Malpura Cyber Labs — Redesigned Client Experience

Premium Apple-inspired client login + full backend audit.

## What changed in this delivery

1. **client-login.html** — Completely improved:
   - Clean two-path choice (“I need a service” / “I’m already a client”)
   - Premium loading & error states with spinner
   - Smooth fade transition into the private client cloud
   - Preserved Firebase auth + server-side profile approval gate
   - Accessible path cards and focus management

2. **BACKEND-AUDIT-REPORT.md** — Full static audit of every API route, Firebase/Backblaze patterns, security checklist, and verification status.

## Quick start (local / Vercel)

```bash
# Install (if you have a package.json with deps)
npm install

# Environment
cp .env.example .env.local   # fill with your real values — never commit secrets

# Vercel
vercel dev
# or deploy preview
vercel
```

## Production safety

- Do not overwrite production environment variables.
- Work on a branch / preview deployment first.
- Existing clients continue to use the same Firebase accounts and Backblaze prefixes.
- Login still redirects to `/client-cloud.html` after successful profile check.

## Required environment variables (names only)

See `.env.example` and the audit report. Typical groups:

- Firebase (client + admin)
- B2_* (Backblaze)
- OVESH_CLOUD_SESSION_SECRET / OVESH_CLOUD_USERNAME
- LIVEKIT_* (optional meetings)
- Email provider keys for welcome/reset/shop flows

## Files of interest

- `client-login.html` — new two-path experience
- `client-cloud.html` — production private workspace
- `dashboard.html` — alternative Apple-style shell (optional)
- `api/oveshcloud-client-files.js` — client file & profile API
- `api/backblaze.js` — storage with quota & ownership
- `lib/oveshcloud-client-cloud.js` — requireClient / requireOwner guards
- `BACKEND-AUDIT-REPORT.md` — detailed findings

---

Ovesh Malpura Cyber Labs · 2026
