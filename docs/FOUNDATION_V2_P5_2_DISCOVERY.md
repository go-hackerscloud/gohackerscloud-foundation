# Foundation V2 P5.2 — SEO and discoverability acceptance

## Baseline evidence
PR #59 merged at e93741d202bf7365f51efe92a970f179f5c64d08 (head); both original CI workflows passed. Functional build logged 322 pages, a generated sitemap and Pagefind index. The nonblocking experience audit checked 16 Explore routes and 2,344 internal link occurrences, reporting 33 review findings: repeated theme-logo alt findings and a curriculum anchor without href. These are not a completed accessibility audit or evidence of broken destinations; inspect the real header logo markup and intentionally hidden resume placeholder before closing them in P5.3. The operator confirmed deployment; manual browser and assistive-technology acceptance are not independently established.

## Changes
- Keep existing page-specific descriptions, page titles, WebSite schema, robots.txt search/training preferences, public routes and build configuration.
- Expand llms.txt with actual free curriculum, stage, study, challenge, career and Academy overview links. Distinguish optional local progress and paid membership; do not promise access to restricted products.
- Extend the existing mandatory discovery validator: unique same-origin sitemap destinations must exist in the static output; priority routes must have matching canonical URLs, nonempty titles/descriptions and no noindex/none meta directives; all syllabus resource and resource-guide page destinations must be included in the sitemap.
- No new dependencies, analytics, page routes, crawler permissions or third-party services. llms.txt is a descriptive guide, not a search-engine indexing requirement or training permission.

## Release gates
1. Require both existing CI workflows to pass; review the new discovery summary and all previous regression/security gates.
2. Verify Hostinger preview and production with HTTP GET, redirect chain, final URL, HTTP status, Content-Type and X-Robots-Tag. Check /, /curriculum/, /start-here/, a representative technical lesson, /robots.txt, /sitemap-index.xml, each listed sitemap and /llms.txt. Expected public content with no login redirect and no unexpected indexing restrictions. Compare canonical metadata with the generated sitemap. Static CI cannot verify HTTP response headers, CDN injection, redirects or live files.
3. In the authorized Google Search Console property for Foundation, submit sitemap-index.xml if not already submitted; verify fetch status, Pages indexing report, and URL Inspection for representative routes. Use actual indexing data; request indexing only when appropriate. Check Bing Webmaster Tools if configured. Do not claim submission, crawling or indexed pages without evidence.
4. Record production revision, URLs, date, results and unresolved findings. Confirm Pagefind search and original free learning controls remain functional.

## Limitations
Public web retrieval on 9 December 2026 returned the curriculum content, but could not retrieve robots.txt, sitemap-index.xml or llms.txt. This does not establish an outage or crawler blocking. No Search Console account inspection, live HTTP header verification, search ranking measurement or indexing confirmation was performed. Separate P5.3 final acceptance should track outstanding accessibility findings, performance and Hostinger scanner evidence.
