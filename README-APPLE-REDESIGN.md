# Ovesh Malpura Cyber Labs — Apple Design System Redesign

Applied the official **Apple** design system from getdesign.md (slug: `apple`).

## What changed

### Design tokens (`css/design-tokens.css`)
Fully replaced with tokens exported from the Apple DESIGN.md via getdesign MCP:
- Exact Apple colour palette (Action Blue #0066cc, parchment #f5f5f7, near-black tiles, pure black nav)
- SF Pro Display / SF Pro Text stack with Inter + system-ui fallbacks
- Apple type scale (17px body, tight tracking on display, weight 600 headlines)
- Spacing system (4/8/12/17/24/32/48/80px)
- Radius system matching Apple (pill CTAs, 18px cards, etc.)
- Single soft product drop-shadow only

### Navigation
Updated to match Apple’s global-nav:
- Solid black bar (`#000000`)
- 44px height
- 12px nav links in white/transparent
- Primary CTA uses Action Blue pill

### Preserved functionality
All existing systems remain intact:
- OV Cloud (client-cloud, oveshcloud/, APIs)
- Admin / CMS
- Firebase auth & config
- Client login / reset / share
- Compiler, shop, mail, college materials
- Blog articles, services pages
- Vercel / package.json dependencies
- All routes and backend references

### Public pages already using the design system
Homepage, About, Services, Blog index + articles, Contact, Privacy, AI Identity, 404, Client entry points — all load `css/main.css` which imports the new tokens.

## How to preview

```bash
cd ovesh-apple-redesign
npx serve .
```

## Design source
- getdesign.md slug: `apple`
- DESIGN.md saved at project root (from MCP get_design)
- Tokens generated via export_tokens (css-vars format)

## Remaining notes
- Large photographic assets from original archives should be restored if missing after extraction.
- Further page-by-page visual polish (hero product tiles, alternating light/dark sections) can be applied on request.
- No backend or API contracts were changed.
