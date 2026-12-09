# Foundation V2 P5.1 — targeted accessibility hardening

## Source findings and changes
- Module and resource review counts lacked explicit status announcements. Add polite status semantics and meaningful progress indicator names.
- Bookmark updates lacked explicit feedback; removing a bookmark rebuilt the list and moved focus to the selector every time. Announce the changed resource and retain focus at the next/previous removal button, falling back to the selector. Clearing a selected resource returns focus to the selector.
- Module card accessible names differed from the visible action. Include visible action text and module name. Select the dedicated filter status node explicitly.
- Syllabus counts could resist wrapping in narrow content widths. Permit wrapping and account for sticky header on module anchors.
- Add scoped forced-colors focus/selection styling and reduced-motion treatment. Do not force a custom palette.

## Manual acceptance (not executed by static CI)
Test Chrome and Safari at desktop, tablet and mobile; test keyboard-only, 200% zoom, narrow viewport, light/dark, reduced motion, and Windows forced colors where available. Test VoiceOver with Safari and NVDA with Firefox or Chrome where available.
1. Navigate via keyboard through the homepage and curriculum, including native Starlight navigation and skip link. Check visible, unobscured focus.
2. Confirm accessible module card names match visible actions, filter buttons expose selection and result counts are announced. Search and filter all/core/security/professional, including empty state.
3. Check module and resource review controls announce counts, retain native labels and provide clear storage statuses. Check all 16 syllabus groups and links, wrapping, zoom and anchor placement.
4. Add/remove bookmarks with keyboard and screen reader. Removing a list item should focus an adjacent removal button or selector when empty; clearing next resource focuses selector. Confirm exact destination and no progress record loss.
5. Confirm reduced-motion and forced-colors modes, readable contrast, no horizontal overflow at narrow widths (except intentional local table/diagram scrolling), and all existing challenge interactions.
6. Sample technical lessons, headings, diagrams, images, and links. Record route, browser, assistive technology, viewport, theme, result and evidence; track unresolved issues separately.
7. Both existing GitHub workflows must pass; preview and repeat critical production checks.

This is a targeted source-based remediation, not a full WCAG conformance assessment, accessibility certification or completed browser audit. Contrast ratios, real screen reader behavior, layout and assistive technology compatibility remain unverified until tested. Existing content, dependencies, storage keys, network boundaries and routes are unchanged.
