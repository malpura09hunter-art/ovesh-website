# Ovesh Malpura Cyber Labs — Full Public Redesign

**Local package only. Does not change the live website.**

## Upgraded pages (new design system)

| Page | Status |
|------|--------|
| Homepage (`index.html`) | Fully redesigned |
| About (`about-ovesh-malpura.html`) | Fully redesigned |
| Services (`services/index.html`) | Fully redesigned |
| Blog index (`blog/index.html`) | Fully redesigned |
| All 10 blog articles | Fully redesigned |
| Contact (`contact.html`) | Fully redesigned |
| Privacy Policy | Fully redesigned |
| AI Identity | Fully redesigned |
| Client Access / Login | Fully redesigned (entry points preserved) |
| Image gallery (`/images/`) | New, crawlable, not in main nav |
| 404 | Fully redesigned |

## Design system

- `/css/design-tokens.css` — colours, type, spacing
- `/css/main.css` — components and layout
- Black / white / neutral greys only
- Inter typography, spacious editorial layout
- No neon, no cyberpunk, no excessive effects

## Still preserved (functional systems)

OV Cloud, admin, client-cloud, client-login forms, APIs, shop, compiler, mail, Firebase, Vercel config, etc. remain in the package so existing functionality continues to work when deployed.

## How to preview

```bash
cd ovesh-website
npx serve .
```

Open the URL shown (usually http://localhost:3000).

Relative paths are used so opening individual HTML files also works.

## Next steps

1. Review every public page.
2. Tell me what to refine.
3. Only after your explicit approval should anything be deployed to production.
