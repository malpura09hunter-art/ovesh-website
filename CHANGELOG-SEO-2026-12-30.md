# CHANGE LOG — SEO / AEO / GEO Implementation
**Date:** 30 December 2026  
**Strategy:** Founder-first homepage + strengthened company identity  
**Status:** Implemented after explicit approval

## Summary of Changes

### Homepage (`index.html`)
- **Title** changed from company-first to founder-first:  
  `Ovesh Malpura | Founder of Ovesh Malpura Cyber Labs`
- **H1** changed to: `Hello, I'm Ovesh Malpura`
- **Meta description** updated to lead with the founder while clearly naming the company
- **Open Graph / Twitter title** updated to match
- **Hero eyebrow** set to: `Founder · Ovesh Malpura Cyber Labs · Mumbai`
- **Hero lead paragraph** rewritten to establish the founder → company relationship with a direct link to `/company/`
- **Navigation** — added explicit “Company” link after “About”

### Cleanup
- Removed junk file: `blog/articles/sedYutYGY`

### Unchanged (intentionally)
- All protected systems (admin, client portal, Firebase, authentication, shop, APIs)
- Company page (`/company/`) — already suitable as official organisation destination
- Service pages, case studies, about page, sitemap, robots.txt, structured data graphs
- No URL changes
- No new logo created
- No fabricated claims or testimonials

## Before → After (Homepage)

| Element | Before (ZIP) | After |
|---------|--------------|-------|
| Title | Ovesh Malpura Cyber Labs \| Web Development, SEO & AI Automation | Ovesh Malpura \| Founder of Ovesh Malpura Cyber Labs |
| H1 | Ovesh Malpura Cyber Labs: Web Development, SEO & AI Automation | Hello, I'm Ovesh Malpura |
| Primary identity | Company | Founder (with clear company relationship) |

## Rationale
Protects existing strong branded performance for “Ovesh Malpura” while establishing clear company identity through navigation, footer, schema, hero relationship language, and the dedicated `/company/` page.

## Next Steps After Deployment
1. Re-submit sitemap in Google Search Console if needed
2. Request indexing for homepage and `/company/`
3. Monitor branded queries for both “Ovesh Malpura” and “Ovesh Malpura Cyber Labs”
4. Do not create additional country doorway pages

---

## Additional Improvements — Company Identity + International Visibility (30 Dec 2026)

### Company Page (`company/index.html`)
- Title strengthened to: `Ovesh Malpura Cyber Labs | Official Company — Mumbai, India`
- Meta description updated with clear founder relationship + explicit target markets
- Opening company description now lists India + UAE, USA, UK, Canada, Australia, Saudi Arabia
- International FAQ answer expanded to cover all target markets and engagement style
- Organization schema description updated for consistency

### Homepage (`index.html`)
- Hero lead paragraph now explicitly lists the target international markets
- Meta description updated with the same market list
- Organization schema description aligned with company page

### Strategy notes
- No country-specific doorway pages created (correct — avoids thin/duplicate content risk)
- No false claims of local offices or teams abroad
- International signal is honest: remote project capability from the listed markets
- Founder-first homepage identity fully preserved

---

## Image Optimisation & Logo Consistency (30 Dec 2026)

### Removed redundant / oversized assets
- `images/logo.PNG` (1.1 MB)
- `ovesh-malpura-portfolio-banner.jpg.PNG` (1.4 MB)
- `ovesh-malpura-cybersecurity.jpg.PNG` (1.1 MB)
- `ovesh-malpura-profile.jpg.PNG` (910 KB)
- Large unused color variant PNGs (`-black`, `-white`, `-transparent`)
- `images/logo-full.png`, `images/logo-icon.png`

### Kept & standardised
- Primary official logo: `images/ovesh-malpura-cyber-labs-logo.png` + efficient `.webp` (30 KB)
- Header/mark variants for UI
- Founder portrait slightly recompressed
- All HTML references updated to point to remaining valid files
- Broken `logo-full.png` reference on company page fixed

### Result
- Significantly reduced payload from unused assets
- Consistent official logo used in schema and key pages
- No broken public image paths on core pages
