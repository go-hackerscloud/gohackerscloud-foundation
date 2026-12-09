import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {ghcExploreRoutes} from '../src/data/ghc-explore-navigation.mjs';
import {foundationModules} from '../src/data/foundation-modules.mjs';

const dist = 'dist';
const readOutput = (file) => {
  const pathname = join(dist, file);
  assert.ok(existsSync(pathname), `Missing built artifact: ${pathname}`);
  return readFileSync(pathname, 'utf8');
};

const homepage = readOutput('index.html');
const robots = readOutput('robots.txt');
const llms = readOutput('llms.txt');
const sitemapIndex = readOutput('sitemap-index.xml');

assert.match(homepage, /GoHackersCloud Foundation/i, 'Homepage title is missing');
assert.match(homepage, /<main\b/i, 'Expected server-readable HTML content');
assert.match(homepage, /application\/ld\+json/i, 'Structured WebSite data missing');
assert.match(homepage, /rel="sitemap"/i, 'Sitemap discovery link missing');

assert.match(robots, /^User-agent:\s*\*\s*$/m);
assert.match(robots, /^Allow:\s*\/\s*$/m);
assert.match(robots, /^Content-Signal:\s*search=yes,\s*ai-train=no\s*$/m);
assert.match(robots, /^Sitemap:\s*https:\/\/foundation\.gohackerscloud\.com\/sitemap-index\.xml\s*$/m);
assert.match(llms, /# GoHackersCloud Foundation/);
assert.match(llms, /https:\/\/foundation\.gohackerscloud\.com\//);

const sitemapURLs = [...sitemapIndex.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
assert.ok(sitemapURLs.length > 0, 'Sitemap index contains no sitemap files');

let combined = '';
for (const absoluteURL of sitemapURLs) {
  const url = new URL(absoluteURL);
  assert.equal(url.hostname, 'foundation.gohackerscloud.com');
  const filename = decodeURIComponent(url.pathname.replace(/^\//, ''));
  assert.match(filename, /^sitemap-\d+\.xml$/);
  const sitemap = readOutput(filename);
  assert.match(sitemap, /<urlset\b/);
  combined += sitemap;
}

assert.ok(combined.includes('https://foundation.gohackerscloud.com/'), 'Homepage absent from sitemap');
assert.ok(combined.includes('/foundation/'), 'Foundation lessons absent from sitemap');
console.log(`Foundation discovery checks passed (${sitemapURLs.length} sitemap file(s)).`);


// P5.2: validate actual sitemap destinations, not just a substring.
const origin='https://foundation.gohackerscloud.com';
const pageURLs=[...combined.matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1].trim());
assert.ok(pageURLs.length>0,'Sitemap must list published pages');
assert.equal(new Set(pageURLs).size,pageURLs.length,'Sitemap URLs must be unique');
const listed=new Set(pageURLs);
function localPage(href){
 const url=new URL(href,origin);
 assert.equal(url.origin,origin,'Expected official Foundation origin: '+href);
 assert.equal(url.search,'','Indexable URLs must not contain queries');
 assert.equal(url.hash,'','Indexable URLs must not contain fragments');
 const decoded=decodeURIComponent(url.pathname);
 assert.ok(!decoded.includes('\\')&&!decoded.split('/').some(part=>part==='.'||part==='..'),'Unexpected sitemap path: '+href);
 const relative=decoded.replace(/^\/+|\/+$/g,'');
 const directoryIndex=relative?relative+'/index.html':'index.html';
 const directFile=relative+'.html';
 const file=existsSync(join(dist,directoryIndex))?directoryIndex:directFile;
 return readOutput(file);
}
for(const url of pageURLs)localPage(url);

const priorityRoutes=[...new Set([
 ...ghcExploreRoutes,
 '/explore/',
 '/learning-stages/','/learning-stages/core/','/learning-stages/security/','/learning-stages/professional/',
 '/learning-hub/career-paths/','/learning-hub/certification-paths/','/learning-hub/interview-paths/',
 ...foundationModules.map(module=>module.link)
])];
function attribute(tag,name){
 const match=tag.match(new RegExp('\\s'+name+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i'));
 return match?.[1]??match?.[2]??match?.[3];
}
for(const route of priorityRoutes){
 const href=origin+route;
 assert.ok(listed.has(href),'Priority page absent from sitemap: '+route);
 const markup=localPage(href);
 const head=markup.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];
 assert.ok(head,'Missing document head: '+route);
 const canonical=[...head.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).filter(t=>(attribute(t,'rel')||'').toLowerCase().split(/\s+/).includes('canonical'));
 assert.equal(canonical.length,1,'One canonical link required: '+route);
 assert.equal(attribute(canonical[0],'href'),href,'Canonical must match the sitemap: '+route);
 const meta=[...head.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0]);
 const description=meta.find(t=>attribute(t,'name')?.toLowerCase()==='description');
 assert.ok(attribute(description||'','content')?.trim(),'Nonempty description required: '+route);
 const robotTags=meta.filter(t=>['robots','googlebot','bingbot'].includes(attribute(t,'name')?.toLowerCase()));
 for(const tag of robotTags){
  const directives=(attribute(tag,'content')||'').toLowerCase().split(/[\s,]+/);
  assert.ok(!directives.includes('noindex')&&!directives.includes('none'),'Priority page has an indexing restriction: '+route);
 }
 assert.ok(/<title\b[^>]*>[^<]+<\/title>/i.test(head),'Page title required: '+route);
}
const curriculum=localPage(origin+'/curriculum/');
const syllabusLinks=[...curriculum.matchAll(/<a\b[^>]*>/gi)].map(m=>m[0]).filter(t=>(attribute(t,'class')||'').split(/\s+/).includes('foundation-directory-link')).map(t=>attribute(t,'href'));
assert.ok(syllabusLinks.length>0,'Published syllabus must contain real resources');
for(const href of syllabusLinks){
 const absolute=new URL(href,origin).href;
 assert.ok(listed.has(absolute),'Syllabus resource missing from sitemap: '+href);
}
const resourceGuideLinks=[...llms.matchAll(/\]\((https:\/\/foundation\.gohackerscloud\.com\/[^)\s]*)\)/g)].map(m=>m[1]);
assert.ok(resourceGuideLinks.length>=15,'Resource guide must contain the main learning and career entry points');
for(const href of resourceGuideLinks){
 if(href===origin+'/sitemap-index.xml')continue;
 assert.ok(listed.has(href),'Resource guide link absent from sitemap: '+href);
}
for(const route of ['/curriculum/','/learning-stages/','/study-plan/','/7-day-challenge/','/portfolio/','/learning-hub/career-paths/','/learning-hub/certification-paths/','/learning-hub/interview-paths/','/ghc-labs/']){
 assert.ok(resourceGuideLinks.includes(origin+route),'Resource guide missing priority destination: '+route);
}
console.log('P5.2 SEO checks passed: '+pageURLs.length+' sitemap destinations, '+priorityRoutes.length+' priority page metadata/canonicals, '+syllabusLinks.length+' syllabus links, '+resourceGuideLinks.length+' resource guide links. Live indexing requires separate verification.');
