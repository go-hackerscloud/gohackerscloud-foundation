# Foundation V2 P2.4 — release acceptance
This is a test protocol, not a record of completed browser tests. Run against the Hostinger preview for the final PR commit, then repeat critical checks against production. Record revision, URL, browser/version, viewport, theme, result and evidence. Do not mark unexecuted checks as passed.

## Automated checks
- Existing dependency-security and functional-content GitHub workflows must pass.
- The existing public landing validator now invokes verify-foundation-v2-journeys.mjs against dist. It checks actual card link attributes and per-card destinations instead of accepting a link elsewhere in the sidebar.
- Optional local reproduction: npm ci; npm run build; node scripts/verify-foundation-v2-journeys.mjs.
- The static check does not execute JS or assess actual visual layout.

## Browser acceptance matrix
Use Chrome and Safari (or equivalent supported browser), desktop 1440x900, tablet 768x1024 and mobile 390x844; check light and dark, keyboard-only navigation and 200% zoom. Use a private window for free-access and local storage checks.

| ID | Route | Action and expected result |
|---|---|---|
| B01 | / | Hero, metrics, six subject groups visible; primary CTA opens Start Here; choose path jumps to actual section; no mandatory login. |
| B02 | /curriculum/ | All 16 cards; Core 7, Security 5, Professional 4; search Linux, combine with filters, use impossible query, clear search and select All; results/count/empty state correct. |
| B03 | /curriculum/ | Three entry actions reach module explorer, syllabus and guided start; expand syllabus and follow a real lesson; sticky header does not obscure anchor. |
| B04 | /learning-stages/ and three stage routes | 16/7/5/4 cards, each with learning outcome, first lesson and correct syllabus anchor. |
| B05 | /study-plan/ and /core-it-devops/ | 12 weekly cards and 7 Core cards; open linked lessons/guides; original independent evidence retained. |
| B06 | /start-here/, /paths/students/, /paths/professionals/ | Three guided actions work on each page. |
| B07 | /learning-hub/career-paths/, /learning-hub/certification-paths/, /learning-hub/interview-paths/ | Nine roles each; primary action matches directory, cross-links open corresponding role. |
| B08 | /7-day-challenge/ | Incomplete quiz prompts; complete three choices; verify score and explanations; retry; mark reviewed; rail updates. Jump to day 7. Reload with saving off: resets. Explicitly enable saving, answer/mark, reload, explicitly opt in to restore; disable saving and clear progress; no learner data sent. |
| B09 | /portfolio/ and sample project | Project cards, diagram, download and adjacent project navigation work. |
| B10 | /curriculum/ and sample technical lesson | Five groups; open/close by keyboard, active link, mobile menu, previous/next destination, Pagefind search. |
| B11 | All sample pages | No unexpected page-wide horizontal overflow, clipping or obscured focus; intentionally scrollable tables/diagrams remain usable. |
| B12 | Production | Verify deployment revision, repeat B01–B03/B08/B10, verify public sitemap and Hostinger scan. |

## Closure
P2.4 is complete only when both CI workflows pass, browser matrix has evidence, and any release-blocking defect is remediated or explicitly accepted with a documented reason. Record remaining advisory discrepancies separately. Preserve the previous deploy for rollback. This PR changes no learner-facing files or dependencies.
