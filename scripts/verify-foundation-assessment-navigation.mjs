import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {foundationModules} from '../src/data/foundation-modules.mjs';

const html = readFileSync('dist/about-gohackerscloud/test-engine/index.html','utf8');
const curriculum = readFileSync('dist/curriculum/index.html','utf8');
const section = html.match(/<section\b[^>]*\bdata-foundation-assessment-navigation(?:=""|(?=\s|>))[^>]*>[\s\S]*?<\/section>/)?.[0];
assert.ok(section,'Rendered native assessment navigation missing');
assert.match(section,/data-release-status="blocked"/);
assert.match(section,/id="foundation-assessment-navigation"/);
assert.match(section,/Integrated Foundation assessments are not yet available/);
assert.deepEqual(foundationModules.map(m=>m.id),Array.from({length:16},(_,i)=>String(i).padStart(2,'0')));
const cards = [...section.matchAll(/<li\b[^>]*\bdata-assessment-module="(\d{2})"[^>]*>[\s\S]*?<\/li>/g)];
assert.deepEqual(cards.map(m=>m[1]),foundationModules.map(m=>m.id));
for (const [i,card] of cards.entries()) {
  assert.match(card[0],/data-assessment-status="unavailable"/);
  assert.match(card[0],/Assessment unavailable/);
  const links=[...card[0].matchAll(/\bhref="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(links,[foundationModules[i].link]);
  assert.ok(existsSync('dist'+foundationModules[i].link+'index.html'),'Canonical module route missing: '+foundationModules[i].id);
}
assert.equal([...section.matchAll(/\bhref="/g)].length,16);
assert.doesNotMatch(section,/<(?:form|input|button|iframe|script)\b/i);
assert.match(curriculum,/href="\/about-gohackerscloud\/test-engine\/#foundation-assessment-navigation"/);
console.log('PASS: 16 native Foundation module study links, blocked assessments, no learner entry controls');
