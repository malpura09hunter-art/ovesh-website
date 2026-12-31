# SEO / AEO / GEO Stage 2 — Implementation Report

Site: https://oveshmalpura.tech/  
Prepared: 11 December 2026  
Base archive: previously SEO/AEO/GEO-optimized static website ZIP.

## Strategic objective
Improve discoverability for the founder/brand and attract qualified enquiries for the services the public site describes. The business is represented as based in Mumbai, India; remote enquiries from the United States and other markets are welcome where scope is suitable. No US office or local storefront is claimed.

## Search-intent map (qualitative; no search-volume claims)
| Page | Primary intent | Supporting themes |
|---|---|---|
| Homepage | Ovesh Malpura / Ovesh Malpura Cyber Labs | web development, software, SEO, automation, cybersecurity |
| /services/web-development/ | business website development | responsive websites, redesign, landing pages, technical foundations |
| /services/application-development/ | web application development | portals, dashboards, workflow applications |
| /services/ai-automation/ | AI workflow automation | process automation, integrations, human review, data safeguards |
| /services/cybersecurity/ | website and application security review | authorized testing, hardening, access control, remediation |
| /services/seo-aeo-geo/ | technical SEO and search visibility | on-page SEO, structured data, AEO/GEO, internal linking |
| /services/osint-research/ | ethical OSINT research | public-source research, due diligence, privacy-aware reporting |
| /about-ovesh-malpura.html | founder / entity verification | founder identity, location, working principles |
| Blog articles | informational questions | cybersecurity, phishing, passwords, cloud, privacy, AI, OSINT |

These are topic and intent targets, not verified search-volume opportunities. Validate query demand and geographic performance in Google Search Console and keyword research tools after the site has real impressions.

## Work completed
- Added six dedicated, crawlable service landing pages under `/services/`.
- Added page-specific titles, descriptions, canonical URLs, Open Graph and Twitter metadata to the new pages.
- Added WebPage, Service and BreadcrumbList JSON-LD to each new service page; provider references the existing Organization entity.
- Rebuilt the service hub with links to all six dedicated pages.
- Updated homepage positioning and replaced generic service-card links with direct links to relevant service pages.
- Expanded the founder page using only facts already present in the public profile; retained the explicit statement that formal cybersecurity certifications are not claimed.
- Rewrote all ten existing blog articles into practical educational guides with steps/checklists and links to primary or official reference material.
- Updated article metadata and synchronized Article JSON-LD headline/description with visible article content.
- Updated blog index descriptions and removed the stale “2025” wording from the mobile security article.
- Added accessible list, FAQ and service footer styles in `css/seo-content.css`; did not replace the existing design system.
- Rebuilt sitemap with canonical public URLs only and added six new service pages. No fabricated `lastmod` dates.
- Updated `llms.txt` as an accurate navigation aid. It is not presented as a ranking signal or guarantee.
- Kept private/authenticated routes out of the sitemap and preserved the existing private-path crawl exclusions.

## Content and trust boundaries
- No fake testimonials, review stars, case-study outcomes, awards, certifications, client logos, office addresses or US locations were created.
- Cybersecurity pages state that testing requires explicit authorization and documented scope.
- OSINT pages state privacy and legal boundaries and exclude private-account access, doxxing and harassment.
- AI automation copy explains human review, data minimization and provider-specific terms; it does not promise fully autonomous or guaranteed productivity outcomes.
- SEO copy makes no ranking, traffic or AI citation guarantees.
- FAQ content is visible to users; no FAQPage rich-result markup was added as a ranking trick.

## Validation performed locally
- Sitemap XML parses successfully and contains 26 intended canonical public URLs; every URL maps to a local page with a title, description and matching canonical.
- All six new service pages have one H1, a unique title, description, canonical URL and parseable JSON-LD graph.
- All ten rewritten articles have one H1, a unique title, description, canonical URL and parseable Article/WebPage/Breadcrumb JSON-LD.
- The existing full-screen compiler interface is an interactive tool rather than a conventional content page and currently has no H1; this is a known semantic-content exception, not a new page regression.
- Local-link checks across the modified homepage, founder page, service hub, service pages, blog index and articles found no broken internal links. Existing image tags checked on key public pages had alt text.
- No new service page is included in robots exclusions.
- API, lib and admin files are byte-identical to the preceding SEO archive; backend and authentication/storage implementation files were not modified. CSS and public HTML content were updated.
- ZIP integrity check performed after packaging.

## Important remaining checks before production
1. Run the site's actual build and JavaScript syntax checks. `node --check` currently reports a syntax error in `oveshcloud/upload-experience.js`. Its SHA-256 is identical in the original, redesigned, stage-1 SEO and stage-2 archives, confirming it is pre-existing and untouched here. Fix and retest this before production if the affected OV CLOUD page is part of the release.
2. Deploy to a Vercel Preview environment and test every page, form, API and authenticated flow.
3. Test every new URL over HTTPS and verify status 200, canonical response and correct rendering.
4. Run Google Rich Results Test / Schema Markup Validator on representative pages; confirm there are no invalid or duplicated graphs.
5. Check PageSpeed Insights / Lighthouse on mobile and desktop; fix real performance issues based on measurements.
6. Submit sitemap in Google Search Console and Bing Webmaster Tools after production deployment.
7. Use Search Console query and page reports to validate the target topics; adjust copy based on real impressions, clicks and enquiries.
8. Build authority through genuine client-approved case studies, relevant mentions and useful original work. Do not manufacture links or reviews.

## References used for editorial and strategy direction
- Google Search Central, SEO Starter Guide: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- Google Search Central, AI features guidance: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- Google Search Central, helpful content guidance: https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- Bing Webmaster Guidelines: https://www.bing.com/webmasters/help/bing-webmaster-guidelines-30fba23a
- NIST SP 800-63B-4: https://pages.nist.gov/800-63-4/sp800-63b.html
- CISA Secure Our World: https://www.cisa.gov/secure-our-world
- OWASP Top 10: https://owasp.org/www-project-top-ten/
- Kali Linux documentation: https://www.kali.org/docs/

## Important note
This is an implementation and local source-validation report, not a claim that the website has already been deployed, crawled, indexed, ranked or cited by AI systems. Those outcomes require production access, third-party tools and ongoing measurement.
