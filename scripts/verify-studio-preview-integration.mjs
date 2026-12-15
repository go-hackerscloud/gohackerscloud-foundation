import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {studioPreviewRelease as release} from '../src/data/foundation-studio-preview-release.mjs';
import {foundationSidebar,sidebarLinks} from '../src/data/foundation-sidebar.mjs';
import {missions,tracks} from '../src/data/foundation-studio-missions.mjs';
import {foundationModules} from '../src/data/foundation-modules.mjs';
assert.equal(release.status,'hold-publication');
assert.equal(release.destination,null);
for(const key of ['publicationAuthorized','runtimeAuthorized','liveCredit'])assert.equal(release[key],false);
assert.equal(release.studioRevision,'d016489cc7bda93a5f2047dc658e8505ab1a0638');
assert.equal(missions.length,15);assert.equal(tracks.length,3);assert.equal(foundationModules.length,16);
assert.equal(sidebarLinks().filter(x=>x==='/studio/').length,1);
assert.ok(foundationSidebar.find(x=>x.label==='Practical Learning').items.some(x=>x.label==='GHC Studio · Practice preview'&&x.link==='/studio/'));
const source=readFileSync('src/components/FoundationStudioPreviewDiscovery.astro','utf8');
assert.ok(!/<(?:script|iframe|form|input)\b|\b(?:fetch|WebSocket|XMLHttpRequest|sendBeacon|localStorage|sessionStorage)\b/.test(source));
assert.ok(!/https?:\/\//.test(source));
for(const [variant,file,expected] of [['home','dist/index.html',['/studio/','/curriculum/']],['studio','dist/studio/index.html',['#studio-catalogue-heading','/curriculum/']]]){
 const html=readFileSync(file,'utf8');
 assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1);
 const panels=[...html.matchAll(/<section\b[^>]*data-studio-discovery="([^"]+)"[^>]*>[\s\S]*?<\/section>/g)];
 assert.equal(panels.length,1);assert.equal(panels[0][1],variant);
 const panel=panels[0][0];
 assert.ok(panel.includes('data-release-status="hold-publication"'));
 assert.ok(panel.includes('LAB-108')&&panel.includes('Remediation and Retest'));
 assert.ok(panel.includes('Awaiting public HTTPS qualification and release approval'));
 assert.ok(panel.includes('no hosted execution, account-synced progress or verified learning credit'));
 const links=[...panel.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>/g)].map(m=>m[1]);
 assert.deepEqual(links.sort(),expected.sort());
 const buttons=[...panel.matchAll(/<button\b[^>]*>/g)].map(m=>m[0]);
 assert.equal(buttons.length,1);assert.match(buttons[0],/\bdisabled(?:[=\s>])/);assert.match(buttons[0],/\bdata-studio-launch\b/);
 if(variant==='studio'){
  assert.ok(html.includes('id="studio-catalogue-heading"'));
  assert.equal((html.match(/\bdata-mission-row="/g)||[]).length,15);
 }
}
console.log('Studio integration PASS: preserved simulation inventory, local navigation only, disabled launch, no publication authorization.');
