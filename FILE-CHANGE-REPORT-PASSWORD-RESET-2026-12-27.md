# File Change Report — Password Reset (2026-12-27)

## Modified files
| File | Reason |
|------|--------|
| `api/send-reset.js` | Production reset URL → `client-reset-password.html`; token normalization; complete flow marks token used only after password update |
| `client-reset-password.html` | Replaced Firebase `oobCode` page with first-party token UI matching Client Portal theme |
| `reset-password.html` | Compatibility redirect to `client-reset-password.html` (preserves query string for older emails) |

## Added files
| File | Reason |
|------|--------|
| `PASSWORD-RESET-FIX-REPORT-2026-12-27.md` | Technical bug-fix documentation |
| `FILE-CHANGE-REPORT-PASSWORD-RESET-2026-12-27.md` | This change list |
| `client-reset-password.html.bak` | Local backup of previous client-reset page (safe to omit from deploy) |

## Deleted files
None.

## Unrelated preservation confirmation
- Admin Panel (`admin/`) — untouched  
- OV CLOUD (`oveshcloud/`, related APIs) — untouched  
- SEO/AEO/GEO/SXO assets, `sitemap.xml`, `robots.txt`, structured data — untouched  
- Client login / registration / dashboard — untouched  
- Global CSS design tokens — untouched  
- `vercel.json` rewrites for verify/complete — already correct; left unchanged  

## Deploy package note
Exclude `*.bak` and large audit markdowns if desired; they are documentation only and not required at runtime.
