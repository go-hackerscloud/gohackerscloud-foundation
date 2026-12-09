import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {foundationModules, foundationGroups} from '../src/data/foundation-modules.mjs';

const built = (route) => join('dist', route.replace(/^\/+/, ''), 'index.html');
const check = (route) => {
  const file = built(route);
  assert.ok(existsSync(file), `Broken Foundation curriculum link: ${route}`);
  return readFileSync(file, 'utf8');
};

assert.equal(foundationModules.length, 16, 'The catalogue must have all 16 modules');
assert.equal(new Set(foundationModules.map(m=>m.id)).size, 16, 'Module IDs must be unique');
assert.equal(new Set(foundationModules.map(m=>m.link)).size, 16, 'Module links must be unique');
for (const group of foundationGroups) assert.ok(foundationModules.some(m=>m.category===group.id), `Empty group: ${group.id}`);

for (const module of foundationModules) {
  assert.ok(module.description && module.outcome, `Missing learner context: ${module.id}`);
  check(module.link);
}
for (const route of ['/', '/start-here/', '/curriculum/', '/study-plan/']) {
  const html = check(route);
  assert.match(html, /GoHackersCloud|Foundation/i, `No Foundation copy: ${route}`);
}
const homepage = check('/');
const curriculum = check('/curriculum/');
assert.match(homepage, /foundation-hero/);
assert.match(curriculum, /data-foundation-explorer/);
// P2.1: validate premium presentation without changing existing navigation gates.
const countClass=(html,name)=>[...html.matchAll(/class="([^"]*)"/g)].filter(([,value])=>value.split(/\s+/).includes(name)).length;
assert.equal(countClass(curriculum,'ghc-curriculum-hero'),1,'Exactly one curriculum hero');
assert.equal(countClass(curriculum,'ghc-lessons-hub-card'),3,'Keep all three entry cards');
assert.equal(countClass(curriculum,'ghc-lessons-icon'),3,'Three accessible decorative entry icons');
assert.equal(countClass(curriculum,'foundation-module-card'),16,'Keep all module cards');
assert.equal(countClass(curriculum,'foundation-module-icon'),16,'Each curriculum module must have an icon');
assert.equal(countClass(curriculum,'foundation-module-meta'),16,'Each curriculum module must describe its free self-paced access');
assert.equal(countClass(homepage,'foundation-module-icon'),0,'Homepage featured cards remain unchanged');
assert.equal((curriculum.match(/<h1(?:\s|>)/g)||[]).length,1,'One semantic page title');
assert.match(curriculum, /<html\b[^>]*\bdata-has-sidebar\b/,'Curriculum sidebar remains');
for(const id of ['foundation-modules','lesson-directory']){
  assert.ok(curriculum.includes('id="'+id+'"')&&curriculum.includes('href="#'+id+'"'),'Stable jump anchor: '+id);
}
for(const category of ['all',...foundationGroups.map(group=>group.id)]){
  assert.ok(curriculum.includes('data-module-filter="'+category+'"'),'Preserve filter: '+category);
}
assert.ok(curriculum.includes('data-module-search')&&curriculum.includes('data-module-empty'),'Search and empty state retained');
assert.equal((curriculum.match(/data-module-card(?:\s|=|>)/g)||[]).length,16,'All sixteen searchable module cards');

for (const module of foundationModules) {
  assert.ok(curriculum.includes(module.link), `Missing curriculum card: ${module.id}`);
}
// The full syllabus is auto-generated from the actual Markdown content.
// Check against local source files so the directory stays complete as Obsidian grows.
const contentRoot = 'src/content/docs/foundation/GoHackersCloud Foundation';
const countMarkdown = (dir) => readdirSync(dir, {withFileTypes:true})
  .reduce((count, entry) => entry.isDirectory()
    ? count + countMarkdown(join(dir, entry.name))
    : count + Number(/\.(md|mdx)$/i.test(entry.name)), 0);
const sourceLessonCount = countMarkdown(contentRoot);
const directoryLinks = [...curriculum.matchAll(/class="foundation-directory-link[^"]*"\s+href="([^"]+)"/g)]
  .map(match => match[1].replaceAll('&amp;', '&'));
// Count actual syllabus details elements, not references inside client scripts.
const syllabusModules = [...curriculum.matchAll(/<details\b[^>]*>/g)]
  .map(match => match[0])
  .filter(tag => /\sdata-foundation-directory-module(?:\s|=|>)/.test(tag));
assert.equal(syllabusModules.length, 16, 'Full lesson directory must contain all 16 modules');
assert.deepEqual(
  syllabusModules.map(tag => tag.match(/\sid="([^"]+)"/)?.[1]).sort(),
  foundationModules.map(module => 'module-' + module.id).sort(),
  'Syllabus must contain each canonical module ID exactly once'
);
assert.equal(directoryLinks.length, sourceLessonCount, 'Lesson directory must include every published Foundation lesson');
assert.equal(new Set(directoryLinks).size, sourceLessonCount, 'Lesson directory has duplicate URLs');
for (const href of directoryLinks) check(href);

const guide = check('/start-here/');
assert.match(guide, /paid Academy subscription/i);
const plan = check('/study-plan/');
assert.match(plan, /12-week/i);
console.log(`Foundation learning checks passed: 16 modules and ${sourceLessonCount} linked lesson pages.`);
