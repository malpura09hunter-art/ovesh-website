# Password reset repair, round 2 (27 Dec 2026)

## Changed files
| File | Change | Why |
|---|---|---|
| api/send-reset.js | New HTML email in the Client Portal theme | Email still used the old green design |
| api/send-reset.js | Token is claimed in the same transaction that validates it; released if the password update fails | Two simultaneous requests could both use one link |
| api/send-reset.js | Other unused links for the account are retired after a successful reset | Older emailed links still changed the password |
| api/send-reset.js | Success response no longer includes `mailer` | It revealed whether an email had an account |
| reset-password.html | No token/oobCode now goes to client-forgot-password.html | "Lost your password?" on client-login.html showed "Link not valid" |

Added: this report. Deleted: none. client-reset-password.html is unchanged.

## Tested locally (real handler and pages; Firebase and Zoho replaced by in-memory stand-ins)
Request, email link, old-path redirect, weak-password retry, reuse, older link, simultaneous submit,
invalid token, 375px layout. External scripts were blocked, so the one page error logged
("firebase is not defined" on the request page) comes from that block.

## Not tested
Live Zoho delivery, live Firestore/Auth, real email clients, login with the new password on production.

## To check (not changed: outside the permitted scope)
client-cloud.html and mail/login.html send Firebase's own reset email. If the Firebase console action URL
points at reset-password.html or client-reset-password.html, those oobCode links will not work, because the
reset page accepts only `token`.

## Note on the earlier report
PASSWORD-RESET-FIX-REPORT-2026-12-27.md says links last 30 minutes. The code uses 2 hours.

## Preview links
api/send-reset.js: on Vercel preview deployments the email links to that preview (VERCEL_BRANCH_URL). Production is unchanged.
