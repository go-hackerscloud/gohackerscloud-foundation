import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {foundationModules} from '../src/data/foundation-modules.mjs';
import {sidebarLinks} from '../src/data/foundation-sidebar.mjs';
const html=path=>readFileSync(path,'utf8');
for(const path of ['dist/index.html','dist/curriculum/index.html']){
 const source=html(path);
 const section=source.match(/<section\b[^>]*\bdata-foundation-account-navigation(?:=""|(?=\s|>))[^>]*>[\s\S]*?<\/section>/)?.[0];
 assert.ok(section,path+' account navigation missing');
 assert.match(section,/data-release-status="blocked"/);
 assert.match(section,/All 16 modules remain open without sign-in/);
 assert.deepEqual([...section.matchAll(/\bhref="([^"]+)"/g)].map(m=>m[1]),['/account/','/account/#join-free','/start-here/','/curriculum/#my-learning']);
 assert.doesNotMatch(section,/<(?:form|input|button|iframe|script)\b/i);
}
const account=html('dist/account/index.html');
assert.match(account,/href="https:\/\/auth\.gohackerscloud\.com\/api\/foundation\/auth\/login"/);
assert.match(account,/Public account registration is not yet open/);
assert.match(account,/href="https:\/\/learn\.gohackerscloud\.com\/l\/31b8400a2e"/);
assert.match(account,/Registration there is not GHC authentication/);
assert.match(account,/id="join-free"/);
assert.match(account,/account activation, an assessment entitlement or an Academy purchase/);
assert.match(account,/not synced to an account/);
assert.match(account,/href="\/curriculum\/#my-learning"/);
assert.ok(sidebarLinks().includes('/account/'));
for(const m of foundationModules)assert.ok(existsSync('dist'+m.link+'index.html'));
const component=html('src/components/FoundationAccountNavigation.astro');
assert.doesNotMatch(component,/<(?:script|form|iframe)\b|\b(?:fetch|localStorage|sendBeacon)\s*\(/);
console.log('PASS: Foundation account navigation, fixed Auth destination, local progress and all 16 public module routes; no activation');
