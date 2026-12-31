# Complete SEO, AEO, GEO & Technical Search Visibility Audit Report
**Project:** Ovesh Malpura Cyber Labs  
**Primary Domain:** https://oveshmalpura.tech  
**Audit Date:** 2026-12-12  
**Auditor:** Implementation pass following master directive

## 1. Source Comparison Summary

### Old Website (ovesh-website-main)
- Solid foundational SEO: unique titles, meta descriptions, Open Graph, Twitter Cards, Person/Organization/WebSite schema on homepage.
- Image sitemap entries with captions for founder photos.
- Basic robots.txt (Allow: /).
- Sitemap with lastmod and image extensions.
- llms.txt present.
- Strong brand entity signals matching Google Knowledge Panel / brand search results.

### Current Redesigned Website (pre-this-pass)
- Significant SEO work already completed in prior stages (SEO-AEO-GEO-IMPLEMENTATION-REPORT.md and STAGE-2).
- Standardized title/description/canonical/robots/OG/Twitter across public pages.
- Page-level WebPage + BreadcrumbList JSON-LD.
- Article schema on blog posts linked to Person/Organization.
- Improved robots.txt excluding private/admin/API paths.
- Service landing pages with dedicated content for Web Development, Application Development, AI Automation, Cybersecurity, OSINT, SEO/AEO/GEO.
- Contact page with official emails (info.oveshmalpuracyberlab@zohomail.in and team.oveshmalpuracyberlabs@protonmail.com).
- Strong AEO-oriented content (direct answers, clear headings, FAQ sections on service pages).

### Gaps Identified & Addressed in This Pass
| Issue | Status |
|-------|--------|
| Sitemap included /images/ directory listing | Fixed – removed from sitemap; kept page indexable for brand image SEO |
| Sitemap lacked priorities, changefreq, consistent lastmod, image markup on homepage | Improved |
| Homepage title leaned service-heavy vs brand "Founder of..." signal preferred by Google brand results | Updated to "Ovesh Malpura \| Founder of Ovesh Malpura Cyber Labs" with strengthened description |
| Minor duplicate meta patterns on some service pages from iterative edits | Cleaned where present |
| No Terms & Conditions page | Left as-is (do not fabricate legal content) |
| Private routes correctly noindexed / disallowed | Confirmed |

## 2. Page-by-Page Status (Public Indexable Pages)

| Page | SEO | AEO | GEO | Technical | Status |
|------|-----|-----|-----|-----------|--------|
| / (Homepage) | Strong unique title, description, canonical, OG, Twitter, Person+Org+WebSite schema | Direct entity answers, clear service overview | Consistent Person/Org entity, sameAs LinkedIn | Canonical, robots index,follow | Optimized |
| /about-ovesh-malpura.html | Good | Strong founder narrative | Person entity reinforced | Breadcrumb + WebPage schema | Good |
| /services/ | Good | Service overview answers | Organization services | Breadcrumb + WebPage | Good |
| /services/web-development/ | Strong, location-aware | FAQ + direct answers | Service schema signals | Full meta + schema | Optimized |
| /services/application-development/ | Strong | Clear differentiation from websites | Service | Full | Optimized |
| /services/ai-automation/ | Strong | Practical scope language | Service | Full | Optimized |
| /services/cybersecurity/ | Strong, responsible framing | Authorization emphasis | Service | Full | Optimized |
| /services/osint-research/ | Strong, ethical boundaries | Clear public-source scope | Service | Full | Optimized |
| /services/seo-aeo-geo/ | Strong | Meta-explanation of methods | Service | Full | Optimized |
| /contact.html | Good, official emails present | Clear contact channels | Contact signals | Full | Good |
| /blog/ + 10 articles | Article schema present | Educational Q&A style | Author attribution | Indexable | Good |
| /shop.html | Present | Project request focus | — | Indexable | Good |
| /compiler.html | Present | Tool utility | — | Indexable | Acceptable |
| /ai-identity.html | Present | AI disclosure | Entity clarity | Indexable | Good |
| /privacy-policy.html | Present | — | — | Indexable | Good |
| /images/ | Brand image gallery | — | Image entity support | Indexable (low priority) | Acceptable |
| Private (admin, login, client-*, oveshcloud, api, mail) | noindex + robots Disallow | N/A | N/A | Correctly excluded | Protected |

## 3. Keyword Mapping (Primary Focus)

**Brand**
- Primary: Ovesh Malpura, Ovesh Malpura Cyber Labs
- Secondary: Ovesh Malpura Mumbai, Founder Ovesh Malpura Cyber Labs

**Website Development**
- Primary: Website Development Services Mumbai, Web Developer Mumbai
- Secondary: Business Website Development, Responsive Website Design, Website Redesign Services

**Web Application Development**
- Primary: Web Application Development, Custom Web Applications
- Secondary: Business Web Applications, Dashboard Development, Client Portal Development

**AI Automation**
- Primary: AI Automation Services, Business Process Automation
- Secondary: AI Workflow Automation, Custom AI Solutions

**Cybersecurity**
- Primary: Cybersecurity Services, Website Security Assessment
- Secondary: Web Application Security, Security Hardening, Authorized Penetration Testing

**OSINT**
- Primary: OSINT Research Services, Open-Source Intelligence
- Secondary: Digital Footprint Analysis, Ethical OSINT

Location signals (Mumbai / India) used naturally; international remote enquiries welcomed without false office claims.

## 4. Structured Data Report

| Schema Type | Pages | Notes |
|-------------|-------|-------|
| Person | Homepage (@id #person) | name, jobTitle, worksFor, address (Mumbai), sameAs LinkedIn, knowsAbout |
| Organization | Homepage (@id #organization) | name, founder, description, email |
| WebSite | Homepage (@id #website) | publisher, inLanguage en-IN |
| WebPage | Most public pages | isPartOf, about, publisher |
| BreadcrumbList | Most public pages | Consistent hierarchy |
| Article / BlogPosting | Blog articles | Linked to Person author |

Validation recommendation: Run Google Rich Results Test and Schema Markup Validator after deployment. No AggregateRating, Review, FAQPage (unless genuine visible FAQs), or LocalBusiness with invented address were added.

## 5. Technical SEO Checklist

- [x] robots.txt – public allow, private disallow, sitemap reference
- [x] XML sitemap – public pages only, priorities, lastmod, image on homepage
- [x] Canonical URLs – HTTPS, consistent
- [x] Unique titles & descriptions
- [x] Open Graph + Twitter Cards
- [x] Semantic HTML + heading hierarchy
- [x] Image alt text & brand images preserved
- [x] No accidental index of private routes
- [x] Mobile viewport present
- [ ] Core Web Vitals – measure on production (Lighthouse / PSI)
- [ ] Google Search Console + Bing Webmaster Tools – external action required
- [ ] Sitemap submission – external action required

## 6. AEO / GEO Notes

Content is written with direct answers near headings, clear entity language ("Ovesh Malpura is the founder of Ovesh Malpura Cyber Labs"), consistent terminology, and practical service boundaries. This supports extraction by Google AI Overviews, Gemini, Perplexity, ChatGPT Search, and similar systems without fabricating credentials or results.

## 7. External Actions Still Required

1. Deploy the final ZIP to production (or Vercel preview first).
2. Validate sitemap & robots.txt over HTTPS.
3. Submit sitemap in Google Search Console and Bing Webmaster Tools.
4. Run Rich Results Test on homepage, about, one service page, one blog article.
5. Measure Core Web Vitals and fix real issues if any.
6. Monitor branded queries and service impressions.
7. Keep Google Business Profile information consistent with website (do not edit GBP via website code).

## 8. Design & Backend Preservation

No visual redesign, color, typography, animation, or layout changes were made. No backend, Firebase, authentication, API, or client-portal logic was modified. Only SEO metadata, sitemap, and targeted content/meta improvements were applied.

---
**Final deliverable:** Updated source ZIP ready for deployment.

---

## Additional SEO Pass — 2026-12-12 (Second Round)

### Further improvements implemented
- Strengthened all 6 service page titles and meta descriptions for better local (Mumbai) + service intent matching.
- Updated services overview and about page titles/descriptions for clearer entity and service signals.
- Polished Organization schema description on homepage for better GEO accuracy.
- Cleaned and reinforced contact page meta with official emails and location.
- Confirmed FAQPage schema is present on all service pages that have visible FAQs.
- Refreshed sitemap lastmod values.
- No design, layout, or backend changes made.

### Expected impact
- Stronger relevance signals for searches such as “website development Mumbai”, “web application development”, “AI automation services”, “cybersecurity services Mumbai”, etc.
- Better alignment between on-page content, schema, and Google brand results.
- Improved extractability for AI answer engines through clearer, more specific descriptions.

### Still recommended (external / content)
1. Deploy + submit sitemap.
2. Add 2–3 short real project case studies (biggest remaining ranking + conversion gap).
3. Measure Core Web Vitals after deploy.
4. Continue publishing useful technical content linked back to service pages.
