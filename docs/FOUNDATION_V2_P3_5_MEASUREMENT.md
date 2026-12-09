# Foundation V2 P3.5 — conversion measurement contract

## Scope and current status

Passive HTML data-ghc-conversion attributes only. These do not send events, set cookies, store identifiers, load tags, or establish conversion rates. No analytics account or production tag configuration is changed. The inspected Foundation Astro config and indexed source searches found no existing GTM, GA or Meta integration; this does not exclude CDN/Hostinger injection, external landing-page tracking or unindexed files. No live browser network trace or tag-manager account access has been verified.

## Event dictionary

| Proposed event | Intent / destination |
|---|---|
| academy_discovery_click | Explore existing Foundation Labs hub (/ghc-labs/) |
| membership_options_click | Review official hands-on lab access page |
| lab_demo_click | Visit official LAB-015 demonstration |
| course_discovery_click | Open Foundation course overview |
| test_discovery_click | Open Foundation test-preparation overview |
| course_catalog_click | Open .org course listing |
| course_offers_click | Open official offers listing |
| free_test_listing_click | Open .org free-test listing |

These are navigation intents, not proof of a lab start, test attempt, checkout, membership or payment. Purchase is intentionally not instrumented. Do not classify a demo click or membership-options click as a purchase, signup or lead. All links continue working without analytics, consent or JavaScript.

## Activation gate — separate approved change

1. Inventory the tags and consent mechanisms actually deployed on Foundation, main website, Academy and checkout/storefront. Review network requests in an incognito browser before consent, after acceptance and after rejection; check both desktop and mobile. Review GTM container versions, GA property/data stream, Google Ads conversion definitions and Meta Events Manager with authorized access.
2. Confirm the applicable privacy notices, data purposes, consent behavior, retention, jurisdiction requirements and third-party processing. No new tag loading, cookies, identifiers or event forwarding until approved. Respect rejection and withdrawal; ensure learning remains accessible.
3. Define a single consent-aware click trigger for the marked anchor or its closest ancestor, including keyboard activation. Validate the fixed event allowlist. Use only reviewed page identifiers and destination categories; exclude learner input, account details, quiz answers, credentials, full URLs with queries/fragments and unnecessary identifiers. Do not create overlapping generic link triggers for the same metrics.
4. Confirm cross-domain attribution only where supported and consented. Do not assume storefront/checkout access, or propagate authentication tokens. Verify real purchases from a trusted commerce transaction source and deduplicate by approved transaction identifier. Do not generate purchase from link click, page view or an unverified success URL.
5. Preview tags, verify exactly one event per approved interaction, no events when consent disallows them, no duplicates and no broken navigation. Publish separately after owner approval; retain rollback version.

## Reporting after activation

Report sessions on Foundation, distinct sessions with academy_discovery_click, lab_demo_click, membership_options_click, course/test intent, and verified paid memberships where attribution is supported. Define denominators explicitly; do not divide total click events by sessions and call it a user conversion rate. Counts at different stages may overlap and users may skip steps. Separate repeat clicks from unique sessions. No revenue or conversion results until real measurements exist.

## Validation

Both existing CI workflows must pass. Static regression validates exact marked links and no active collection in the five touched components. Browser acceptance: verify unchanged appearance, destination links, free access and no additional analytics requests caused by this PR. Review pre-existing manual LAB-015, external listings and production security acceptance separately.
