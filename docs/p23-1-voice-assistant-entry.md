# P23.1 — Native Voice Assistant entry (disabled release candidate)

This source candidate adds an inert native entry to the learning surface.
Ordinary builds, requests and previews render no Voice entry/link, and there
is no environment, cookie, query or client-side switch. The component contains
no media access, identity payload, credential exchange, iframe, cross-origin API,
tracking, storage or production Voice destination. A later reviewed release
must compose independent server-authoritative Voice admission. Do not deploy
or enable this candidate as a learner-facing feature.

The separate, explicitly invoked Astro fixture uses the same actual
presentation component (and hard-off wrapper); its only destination is the
reserved synthetic HTTPS origin https://voice-ai.ghc.test/. Its alternate
source directory and build output are under qualification and node_modules,
not the ordinary public routes or dist. The rendered qualification card labels
its synthetic scope and requires independent Voice access.

The fixture browser intercepts every request, never forwards traffic, uses
distinct synthetic host-only cookies, and models source and Voice decisions
with in-memory state. It tests a fixed top-level link, keyboard and responsive
rendering, guest/wrong scope/unentitled/expired denial, independent Voice
authorization, no credentials in the URL, host-only cookie/referrer boundaries,
local cookie removal, and simulated outage/global revocation. It is not a
trusted network TLS test, real Auth/SSO/Voice authorization, actual logout
endpoint, microphone or model qualification; those must be accepted separately.
The ordinary site keeps all current free/public and protected learning behavior.

Run on a developer workstation or disposable CI runner only, using the
existing locked dependencies:

```sh
node qualification/voice-entry/verify-source.mjs
node node_modules/astro/bin/astro.mjs build --config qualification/voice-entry/astro.config.mjs
# Pass an existing disposable installation of Playwright 1.65.2 + Chromium.
node qualification/voice-entry/browser.mjs /absolute/path/to/node_modules/playwright
```

The dedicated Voice Assistant native entry qualification workflow does this
without altering the app lockfile or deployment artifacts. Existing full build
and functional/security checks remain mandatory. No production or hosted
staging provisioning, registration, workload, deployment or learner activation
is authorized.
