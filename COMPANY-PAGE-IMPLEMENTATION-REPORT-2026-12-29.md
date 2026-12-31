# Ovesh Malpura Cyber Labs — Independent Company Page Implementation Report
**Date:** 2026-12-29  
**URL:** https://oveshmalpura.tech/company/  
**Project type:** Addition-only (no homepage redesign, no navigation or footer changes on existing pages)

---

## 1. Summary of Delivery

A fully independent corporate company page has been created at `/company/`.

| Item | Status |
|------|--------|
| Independent page at `/company/` | Complete |
| Premium black-and-white corporate design | Complete |
| Official logo integration | Complete (uses supplied logo.PNG) |
| Founder identity (no fabricated photo) | Complete |
| Service-based content architecture | Complete |
| AEO (FAQ + direct answers) | Complete |
| GEO / entity consistency | Complete |
| Knowledge Graph JSON-LD | Complete |
| Technical SEO (title, meta, canonical, OG, robots) | Complete |
| Image search optimisation (logo gallery + image sitemap entry) | Complete |
| Sitemap updated (existing entries preserved) | Complete |
| Homepage / nav / footer / services / admin / cloud / auth untouched | Confirmed |

---

## 2. Absolute Preservation Compliance

The following were **not** modified:

- Homepage (`index.html`) content, design or navigation
- Homepage footer links
- Existing service pages under `/services/`
- Admin panel, client dashboard, authentication
- OV CLOUD, APIs, Firebase configuration
- Email functionality, shop, checkout, payment integrations
- Backend architecture
- Existing branding assets (new logo added alongside)
- Existing SEO on other pages

The company page is reachable via its direct URL and the updated sitemap. It is **not** linked from the homepage navigation or footer.

---

## 3. Page Structure

1. **Hero** — Official logo, company name, tagline “We Build · We Secure · We Innovate”, short positioning statement, primary CTAs  
2. **Company introduction** — Clear description of what the company does  
3. **Mission & Vision** — Concise, non-promotional statements  
4. **Founder section** — Ovesh Malpura identity, location, LinkedIn, company email (no invented photograph)  
5. **Service divisions** — Website Development, Application Development, AI Automation, Cybersecurity, Hosting & Domain Management, plus pointer to full services catalogue (links to existing `/services/*` pages)  
6. **Business problems addressed** — Honest problem framing without fabricated clients or results  
7. **International availability** — Mumbai base, remote delivery, priority markets listed without claiming local offices  
8. **Engagement process** — Enquiry → Scope → Written agreement → Delivery  
9. **Brand image gallery** — Official logo assets with descriptive alt text  
10. **FAQ** — 11 high-intent questions with direct answers + FAQPage schema  
11. **Contact / enquiry panel** — Email, phone, location, CTAs to existing contact form  

---

## 4. Technical SEO Implemented

| Element | Implementation |
|---------|----------------|
| Title | `Ovesh Malpura Cyber Labs \| Company — Web Development, AI Automation & Cybersecurity` |
| Meta description | Service-oriented, accurate, under recommended length |
| Canonical | `https://oveshmalpura.tech/company/` |
| Robots | `index,follow` with max-image-preview / max-snippet |
| Open Graph | Full set + official logo image |
| Twitter Card | summary_large_image |
| Semantic HTML | Proper H1–H2 hierarchy, sections, ARIA where needed |
| Mobile | Responsive, viewport meta, mobile-first layout |
| Image alt | Descriptive, brand-focused |
| Internal links | Only to existing public pages (services, contact, about, shop, blog) |
| External | LinkedIn only |
| No noindex | Confirmed |

---

## 5. Structured Data (JSON-LD)

`@graph` includes:

- **Organization** (`#organization`) — name, logo, founder, address, email, telephone, areaServed, knowsAbout, contactPoint, sameAs  
- **Person** (`#person`) — Ovesh Malpura, jobTitle Founder, worksFor Organisation  
- **WebPage** — company page entity  
- **BreadcrumbList** — Home → Company  
- **Service** entities (5) — linked to Organisation  
- **FAQPage** — 11 questions with accepted answers  
- **ImageObject** — official logo with dimensions  

Stable `@id` values reuse the existing site identifiers for entity consistency.

---

## 6. AEO & GEO

- Direct, concise answers to common company and service questions  
- FAQ structured data (FAQPage) following common search guidelines  
- Consistent entity language across visible content and schema  
- Clear founder–company relationship  
- Contact information in both human-readable and machine-readable form  
- No promises of guaranteed AI citations or rankings  

---

## 7. Service-Based Keyword Architecture (Mapping Report)

### Division A — Website Development
- **Primary themes:** Website Development Services, Web Development Company, Custom Website Development, Professional Website Development, Business Website Development, Corporate Website Development, Full-Stack Web Development, Responsive Website Development, Website Redesign Services, Website Maintenance Services, Website Performance Optimization  
- **Commercial intent:** Hire a Website Developer, Custom Business Website Development, Affordable Professional Website Development, International Website Development Services  
- **Landing content:** Company page capability card + existing `/services/web-development/`  
- **Structured data:** Service entity  
- **Conversion path:** Capability card → service page or Contact  

### Division B — Application Development
- **Primary themes:** Application Development Services, Custom Application Development, Web Application Development, Business Application Development, SaaS Application Development, Client Portal Development, Admin Dashboard Development, API Development and Integration  
- **Landing content:** Company page + `/services/application-development/`  
- **Structured data:** Service entity  

### Division C — AI Automation
- **Primary themes:** AI Automation Services, AI Automation Company, Business Process Automation, AI Workflow Automation, Custom AI Integration, AI-Powered Business Solutions, Intelligent Business Automation  
- **Landing content:** Company page + `/services/ai-automation/`  
- **Structured data:** Service entity  

### Division D — Cybersecurity
- **Primary themes:** Cybersecurity Services, Website Security Services, Web Application Security Assessment, Vulnerability Assessment Services, Website Security Audit, Security Hardening Services, Secure Web Application Development  
- **Important constraint:** Only authorised, genuinely deliverable services are described. No claims of unsupported certifications or unauthorised testing.  
- **Landing content:** Company page + `/services/cybersecurity/`  

### Division E — Hosting, Domains & Website Management
- **Primary themes:** Website Hosting Management, Domain Management Services, Website Migration Services, Domain Migration Services, DNS Configuration Services, Website Deployment Services, Website Technical Maintenance  
- **Landing content:** Company page + `/services/hosting-domain-management/`  

**Note:** Search volumes, keyword difficulty and ranking positions are **not** invented. Actual demand and competition should be validated in Google Search Console and keyword tools after indexing.

---

## 8. Image Search Optimisation

- Official logo (`images/logo.PNG`) used as primary brand asset  
- Descriptive filenames and alt text  
- Image included in sitemap with title and caption  
- Permanent public HTTPS URL: `https://oveshmalpura.tech/images/logo.PNG`  
- Additional logo variants (logo-full, logo-mark, logo-card) presented in brand gallery  

No ranking guarantees are claimed.

---

## 9. SXO / Conversion

- Clear statements of what the company does, who it serves and how engagement works  
- Primary CTAs: “Discuss Your Project”, “Request a Consultation”, “Explore Services”, “Contact form”  
- All CTAs point to existing contact infrastructure  
- No new payment gateway, authentication, WhatsApp button or fabricated testimonials  

---

## 10. Sitemap & Robots

- `sitemap.xml` updated with `/company/` entry (priority 0.9, monthly, image entry for logo)  
- All previous URL entries preserved  
- `robots.txt` already allows public pages; `/company/` is not disallowed  

---

## 11. Validation Checklist (Pre-Delivery)

| Check | Result |
|-------|--------|
| Page loads as standalone HTML | Yes |
| Canonical points to `/company/` | Yes |
| No accidental noindex | Yes |
| JSON-LD well-formed (graph) | Yes |
| H1 unique and present | Yes |
| Logo alt text present | Yes |
| Mobile responsive layout | Yes (CSS media queries) |
| Links to existing public pages only | Yes |
| Homepage / nav / footer unchanged | Yes |
| Sitemap contains new URL | Yes |
| No invented clients, awards or certifications | Yes |

**Recommended post-deploy checks:**
1. Submit updated sitemap in Google Search Console  
2. Inspect URL for `/company/`  
3. Validate structured data with Google Rich Results Test  
4. Confirm logo image is crawlable  
5. Monitor impressions and queries for service-related terms over 4–8 weeks  

---

## 12. Files Changed / Added

| Path | Action |
|------|--------|
| `company/index.html` | **Created** — full independent company page |
| `images/logo.PNG` | **Added** — official logo supplied by client |
| `sitemap.xml` | **Updated** — company URL + image entry appended; existing entries preserved |
| `COMPANY-PAGE-IMPLEMENTATION-REPORT-2026-12-29.md` | **Created** — this report |
| `KEYWORD-MAPPING-COMPANY-2026-12-29.md` | **Created** — service keyword architecture summary |

No other existing files were modified.

---

## 13. Future Measurement Plan

If Google Search Console and analytics are already configured:

- Track impressions, clicks, average position and queries for `/company/`  
- Segment by country (IN, US, UK, AE, CA, AU)  
- Monitor service-related queries (web development company, AI automation services, website security assessment, etc.)  
- Measure qualified enquiries originating from the contact form  
- Review Core Web Vitals for the new page after indexing  

Never claim rankings without verified Search Console data.

---

## 14. Business Objective Alignment

The page establishes:

- A clear, discoverable **company entity** distinct from but connected to the founder  
- Service-intent content that can compete for relevant searches beyond the company name  
- Structured data and FAQ architecture usable by search engines and AI answer systems  
- A professional conversion path that does not rely on fabricated social proof  

It does so without redesigning the homepage or linking the new page from existing primary navigation.

---

**Implementation completed:** 2026-12-29  
**Ready for deployment to https://oveshmalpura.tech/company/**

---

## 15. Post-Implementation Enhancements (Same Day)

Additional Google Images optimisation performed:

- Primary logo public URL standardised to `/images/ovesh-malpura-cyber-labs-logo.png`
- White-background and black-background logo variants created and published
- WebP versions generated for performance
- Hero image, Open Graph, Twitter Card, JSON-LD logo, and image sitemap updated to the descriptive primary URL
- Brand gallery expanded with the new variants and accurate alt text
- llms.txt updated with official company page reference

All previous preservation guarantees remain in force. Homepage, navigation, footer, services, auth, cloud, and backend systems were not modified.


---

## Revision 2 Addendum — 2026-12-29

The earlier statement that the company page was not linked from the homepage navigation or footer is superseded by the follow-up SEO implementation. The current archive now links `/company/` from the public primary navigation across the site, includes contextual company-profile links from the homepage and founder page, and updates Person/Organization entity relationships. See `SEO-AEO-GEO-IMPLEMENTATION-REPORT-2026-12-29-R2.md` for the exact changes and validation boundaries.
