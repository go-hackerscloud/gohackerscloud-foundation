import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SOURCE } from './source.mjs';

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const mount = read(SOURCE.mount);
assert.match(mount, /import GhcVoiceAssistantEntry from ['"](?:\.\.\/)+components\/GhcVoiceAssistantEntry\.astro['"];/);
assert.equal((mount.match(/<GhcVoiceAssistantEntry\s*\/>/g) || []).length, 1);
const wrapper = read('src/components/GhcVoiceAssistantEntry.astro');
assert.match(wrapper, /const learnerActivationAuthorized = false;/);
assert.match(wrapper, /\{learnerActivationAuthorized && <GhcVoiceAssistantCard \/>\}/);
assert.doesNotMatch(wrapper, /Astro\.(?:props|request|cookies|locals|url)|import\.meta\.env|process\.env|fetch\s*\(|<script\b/);
const card = read('src/components/GhcVoiceAssistantCard.astro');
assert.deepEqual([...card.matchAll(/\bhref="([^"]+)"/g)].map(match => match[1]), ['https://voice-ai.ghc.test/']);
assert.match(card, /rel="noreferrer" referrerpolicy="no-referrer"/);
assert.doesNotMatch(card, /<(?:script|iframe|form|input|button)\b|\b(?:fetch|sendBeacon|getUserMedia|localStorage|sessionStorage)\b|target=/i);
assert.doesNotMatch(read('astro.config.mjs'), /qualification\/voice-entry|ghc-voice-entry-qualification/);
assert.equal(SOURCE.audience, 'urn:ghc:iam:' + SOURCE.id);
assert.equal(SOURCE.action, SOURCE.id + ':learn');
if (SOURCE.id === 'academy') {
  const { isProtectedAcademyPath, isPublicAcademyPath } = await import('../../src/data/academyAccessPolicy.mjs');
  assert.equal(isProtectedAcademyPath(SOURCE.path), true);
  assert.equal(isPublicAcademyPath(SOURCE.path), false);
} else {
  assert.match(mount, /<FoundationLearningEntry\s*\/>/);
  assert.match(mount, /Do not enter credentials or login codes on the Foundation website/);
  const learning = read('src/components/FoundationLearningEntry.astro');
  assert.match(learning, /Keep studying without an account/);
  assert.match(learning, /Account access not yet open/);
}
console.log('PASS: exact inert native mount, hard-disabled default, separate fixture, fixed destination and existing learning boundary');
