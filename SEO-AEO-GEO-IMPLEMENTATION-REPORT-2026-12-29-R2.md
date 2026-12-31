# SEO, AEO & GEO Implementation Report — Revision 2

**Project:** Ovesh Malpura Cyber Labs  
**Website:** https://oveshmalpura.tech/  
**Implementation date:** 29 December 2026  
**Source:** `OVESH-MALPURA-CYBER-LABS-FACTS-COMPLETE-2026-12-29(1).zip`

## Executive summary

This revision implements source-level improvements to the existing website. It does not claim that search rankings, indexing, AI citations or external authority have increased; those outcomes require live crawling and third-party measurement after deployment.

The main verified architectural weakness addressed was the weak discoverability of the company profile. The company page was already present and included in the sitemap, and the homepage footer already linked to it, but the page was absent from the primary navigation and was not consistently linked from other public pages. The company link has now been added to the primary navigation and relevant footers across the public website. The homepage and founder page also include contextual links to the company profile.

## Implemented changes

### 1. Internal linking and entity discovery

- Added a `Company` navigation link to public pages that use the site's primary navigation, using correct relative paths for nested directories.
- Added a contextual `Company profile` link in the homepage founder section.
- Added a visible `View the company profile` link on the founder page.
- Added company links to public-page footers where an About link was present and a company link was absent.
- Preserved existing homepage footer company link.
- Avoided adding a redundant self-link to the company page's own navigation/footer.

### 2. Person and Organization entity consistency

- Updated the homepage Person entity URL to the dedicated founder profile: `https://oveshmalpura.tech/about-ovesh-malpura.html`.
- Updated the company-page Person entity URL to the same founder profile URL.
- Aligned the founder job title to `Founder and Web Developer` on the company page.
- Added complete Person and Organization nodes to the founder page's JSON-LD graph, using the existing stable identifiers:
  - `https://oveshmalpura.tech/#person`
  - `https://oveshmalpura.tech/#organization`
- Connected the founder page's WebPage entity to the Person entity through `mainEntity`.
- Kept the verified LinkedIn profile as the `sameAs` identity link. No unverified profiles were added.
- Kept the Mumbai, Maharashtra, India location and the stated remote-project availability. No overseas offices, awards, certifications or clients were invented.

### 3. Metadata quality

Shortened overlong descriptions on:

- Blog index
- AI automation service
- Application development service
- Cybersecurity service
- Ethical OSINT service
- SEO, AEO and GEO service
- Web development service
- Shop
- Privacy policy

Removed the obsolete homepage `meta keywords` element. Search engines do not use that tag as a ranking input; relevant topics remain expressed in visible content and page metadata.

### 4. Sitemap

- Refreshed `lastmod` dates for pages changed in this revision.
- Preserved existing sitemap URL entries and image sitemap entries.
- Preserved the company page and case-study URLs.
- XML syntax validation passed.

### 5. Preserved systems

No intentional changes were made to:

- Site-wide visual theme, layout, typography or brand colours
- Official logo artwork or existing photography
- Shop pricing or enquiry flow
- Client portal, login, password reset or authentication logic
- Firebase configuration and security rules
- API functions, backend integrations or email workflows
- Existing Vercel rewrites and deployment configuration

## Validation performed

The following local source checks were run against the extracted website:

| Check | Result |
|---|---|
| Public HTML pages inspected | 43 |
| Primary navigation company link | Present on public pages with primary navigation, except the company page itself |
| JSON-LD syntax parsing | Passed for inspected public pages |
| Sitemap XML parsing | Passed |
| Sitemap URL file existence | Passed for listed page URLs |
| Duplicate page titles | None found in inspected public HTML |
| Duplicate meta descriptions | None found in inspected public HTML |
| Overlong descriptions above 165 characters | None remaining in inspected public HTML |
| Local link check | One route-style path remains: `/ovesh/login`; this is handled by an existing Vercel rewrite to the OV CLOUD application and is not a missing static file |

These are source/archive checks, not live HTTP tests. They do not establish that the deployed website is serving the updated files.

## Remaining work requiring deployment or external access

The following cannot honestly be marked complete from a ZIP alone:

1. Deploy the updated files to the production host.
2. Test the live homepage, founder page, company page, service pages and navigation over HTTPS.
3. Submit or re-submit the sitemap in Google Search Console and Bing Webmaster Tools.
4. Use URL Inspection to confirm indexing and canonical selection for priority pages.
5. Review Search Console query and page data after sufficient collection time.
6. Measure branded and non-branded rankings in defined countries and devices.
7. Monitor AI answer citations and referrals through repeatable query sampling and analytics where available.
8. Build genuine external authority through accurate profiles, legitimate project references, client-approved testimonials and relevant editorial mentions. These cannot be fabricated or completed by changing website files.

## Scoring and claims

No new live-ranking score is assigned in this report. Technical source checks can show that markup and navigation are present, but they cannot prove ranking positions or AI visibility. The previous 71/100 figure should be treated as an indicative source-level assessment, not a measured Google or AI platform score.

A defensible follow-up score should combine:

- Technical crawl and indexation evidence
- Search Console impressions, clicks, queries and average positions
- Bing Webmaster data
- Backlink and referring-domain evidence
- Real page performance measurements
- Repeatable AI answer visibility checks

## Deployment checklist

- [ ] Deploy the complete updated website directory.
- [ ] Confirm `/company/` loads and its navigation links work.
- [ ] Confirm the `Company` navigation item works on homepage, founder, blog and service pages.
- [ ] Confirm the homepage and founder page link contextually to `/company/`.
- [ ] Confirm JSON-LD in the live HTML and validate it with Schema.org Validator.
- [ ] Inspect the homepage, founder page and company page in Google Search Console.
- [ ] Submit `https://oveshmalpura.tech/sitemap.xml`.
- [ ] Monitor actual queries and ranking changes rather than relying on implementation claims.

---

**Revision note:** This report supersedes the earlier company-page implementation report's statement that the company page was intentionally not linked from the existing navigation. The current archive now includes those internal links.
