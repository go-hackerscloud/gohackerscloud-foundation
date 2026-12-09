// P2.4: inspect component-local links in the compiled site, not merely
// whether the same URL happens to appear in the global sidebar.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {foundationModules} from '../src/data/foundation-modules.mjs';
import {foundationStudyWeeks,foundationCoreJourney} from '../src/data/foundation-study-cards.mjs';
import {ghcCareerPathways,ghcCareerURL,ghcCertURL,ghcInterviewURL} from '../src/data/ghc-career-pathways.mjs';

const html=route=>{
  const file=join('dist',route.replace(/^\/+/,''),'index.html');
  assert.ok(existsSync(file),'Missing page '+route);
  return readFileSync(file,'utf8');
};
const attr=(tag,key)=>tag.match(new RegExp('\\s'+key+'="([^"]*)"'))?.[1];
const hasClass=(tag,name)=>(attr(tag,'class')||'').split(/\s+/).includes(name);
const tags=(markup,name)=>[...markup.matchAll(new RegExp('<'+name+'\\b[^>]*>','g'))].map(m=>m[0]);
const links=(markup,cls)=>tags(markup,'a').filter(t=>!cls||hasClass(t,cls)).map(t=>attr(t,'href'));
const articles=(markup,cls)=>[...markup.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)].map(m=>m[0]).filter(t=>hasClass(t.slice(0,t.indexOf('>')+1),cls));
const same=(actual,expected,message)=>assert.deepEqual([...actual].sort(),[...expected].sort(),message);
const home=html('/');
same(links(home,'ghc-v2-metric'),['/curriculum/','/learning-stages/','/learning-hub/career-paths/','/portfolio/'],'Homepage metrics must link to their actual directories');
same(links(home,'foundation-primary'),['/start-here/'],'Primary free entry');
same(links(home,'foundation-secondary'),['/#choose-your-path'],'Path selection link');
assert.ok(tags(home,'section').some(t=>attr(t,'id')==='choose-your-path')||/\sid="choose-your-path"/.test(home),'Homepage path anchor missing');
const curriculum=html('/curriculum/');
same(links(curriculum,'ghc-lessons-hub-card'),['#foundation-modules','#lesson-directory','/start-here/'],'Curriculum entry card destinations');
const cards=tags(curriculum,'a').filter(t=>hasClass(t,'foundation-module-card'));
same(cards.map(t=>attr(t,'href')),foundationModules.map(m=>m.link),'Actual curriculum card destinations');
for(const m of foundationModules){
 const card=cards.find(t=>attr(t,'href')===m.link);
 assert.equal(attr(card,'data-module-category'),m.category,'Module filter metadata '+m.id);
 assert.ok(attr(card,'data-module-query')?.includes(m.id),'Search metadata '+m.id);
 html(m.link);
}
for(const category of ['all','core','security','professional']){
 const button=tags(curriculum,'button').find(t=>attr(t,'data-module-filter')===category);
 assert.ok(button,'Missing filter '+category);
 assert.equal(attr(button,'aria-pressed'),String(category==='all'),'Default filter state');
}
for(const [route,category] of [['/learning-stages/','all'],['/learning-stages/core/','core'],['/learning-stages/security/','security'],['/learning-stages/professional/','professional']]){
 const expected=foundationModules.filter(m=>category==='all'||m.category===category);
 const actual=articles(html(route),'ghc-stage-module');
 assert.equal(actual.length,expected.length,'Stage card inventory '+route);
 same(actual.flatMap(card=>links(card)),expected.flatMap(m=>[m.link,'/curriculum/#module-'+m.id]),'Stage cards must link to lessons and syllabus '+route);
 for(const m of expected)assert.ok(curriculum.includes('id="module-'+m.id+'"'),'Missing syllabus anchor '+m.id);
}
const weekly=articles(html('/study-plan/'),'ghc-study-card');
assert.equal(weekly.length,12);
for(const [i,week] of foundationStudyWeeks.entries()){
 same(links(weekly[i]),week.modules.map(id=>foundationModules.find(m=>m.id===id).link),'Weekly links '+week.week);
}
const core=articles(html('/core-it-devops/'),'ghc-study-card');
assert.equal(core.length,7);
for(const [i,item] of foundationCoreJourney.entries())same(links(core[i]),[item.href],'Core guide '+item.id);
for(const [route,primary] of [['career-paths',ghcCareerURL],['certification-paths',ghcCertURL],['interview-paths',ghcInterviewURL]]){
 const roles=articles(html('/learning-hub/'+route+'/'),'ghc-route-card');
 assert.equal(roles.length,ghcCareerPathways.length);
 for(const [i,role] of ghcCareerPathways.entries()){
  same(links(roles[i]),[ghcCareerURL(role.id),ghcCertURL(role.id),ghcInterviewURL(role.id)],'Role card destinations '+role.id);
  same(links(roles[i],'ghc-role-primary'),[primary(role.id)],'Correct primary action '+role.id);
 }
}
console.log('P2.4 static journey checks passed: actual homepage, curriculum, stage, weekly, Core IT and role card destinations. Interactive browser checks remain separate.');


// P3.1: optional Academy discovery follows free resources, never gates them.
for(const route of ['/','/curriculum/']){
 const markup=html(route);
 const panel=[...markup.matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/g)].map(m=>m[0]).filter(section=>hasClass(section.slice(0,section.indexOf('>')+1),'ghc-academy-discovery'));
 // The panel contains no nested sections; assert exact actions even if another
 // component elsewhere also links to the same destination.
 assert.equal(panel.length,1,'One optional Academy panel on '+route);
 same(links(panel[0]),['/ghc-labs/','https://gohackerscloud.com/hands-on-cybersecurity-labs','/ghc-labs/track-selection/','/ghc-labs/how-it-works/','/ghc-labs/faq/'],'Academy discovery destinations '+route);
 assert.ok(panel[0].includes('Foundation remains free.')&&panel[0].includes('separate and subject to their own terms.'),'Separate access disclosure required');
 for(const href of links(panel[0]).filter(h=>h.startsWith('/')))html(href);
}
const component=readFileSync('src/components/FoundationAcademyDiscovery.astro','utf8');
assert.ok(!/<script\b|<form\b|\b(?:fetch|sendBeacon|localStorage|XMLHttpRequest)\b/.test(component),'Discovery must remain navigation only');
for(const [path,preceding] of [['src/content/docs/index.mdx','<FoundationResourceHub />'],['src/content/docs/curriculum/index.mdx','<FoundationLessonDirectory />']]){
 const source=readFileSync(path,'utf8');
 assert.ok(source.indexOf(preceding)>=0&&source.indexOf('<FoundationAcademyDiscovery />')>source.indexOf(preceding),'Free learning comes before optional Academy discovery');
}


// P3.2: one explicit demonstration destination on each approved public page.
for(const route of ['/','/curriculum/','/ghc-labs/']){
 const markup=html(route);
 same(links(markup,'ghc-lab-demo-link'),['https://gohackerscloud.com/lab-015'],'Exact demo destination '+route);
 const cardCount=tags(markup,'div').filter(t=>hasClass(t,'ghc-lab-demo-card')).length;
 assert.equal(cardCount,1,'One demonstration card '+route);
}
const demoSource=readFileSync('src/components/FoundationLabDemo.astro','utf8');
assert.ok(demoSource.includes('separate from the free Foundation curriculum and Academy membership'),'Demo access distinction required');
assert.ok(!/<script\b|<iframe\b|<form\b|\b(?:fetch|sendBeacon|localStorage|XMLHttpRequest)\b/.test(demoSource),'Demo card must remain a link, not an embedded runtime or tracking mechanism');
const discoverySource=readFileSync('src/components/FoundationAcademyDiscovery.astro','utf8');
assert.ok(discoverySource.indexOf('<FoundationLabDemo />')>discoverySource.indexOf('</section>'),'Existing Academy discovery panel remains intact');


// P3.3: distinguish confirmed free Foundation checks from external listings.
const courses=html('/about-gohackerscloud/courses/');
const tests=html('/about-gohackerscloud/test-engine/');
same(links(courses,'ghc-discovery-primary'),['https://www.gohackerscloud.org/courses'],'Official course listing');
same(links(courses,'ghc-discovery-card'),['/curriculum/','https://gohackerscloud.com/ghc-offers','/learning-hub/aws-clf-c02/'],'Course discovery resources');
same(links(tests,'ghc-discovery-primary'),['https://www.gohackerscloud.org/freetest'],'Official external test listing');
same(links(tests,'ghc-discovery-card'),['/curriculum/','/7-day-challenge/','/about-gohackerscloud/courses/'],'Test discovery must include confirmed free challenge');
const preparationRoutes=['/about-gohackerscloud/courses/','/about-gohackerscloud/test-engine/','/7-day-challenge/'];
same(links(html('/study-plan/'),'ghc-preparation-card'),preparationRoutes,'Study plan optional next steps');
for(const route of preparationRoutes)html(route);
const preparationSource=readFileSync('src/components/FoundationPreparationDiscovery.astro','utf8');
assert.ok(!/<script\b|<form\b|<iframe\b|\b(?:fetch|sendBeacon|localStorage|XMLHttpRequest)\b/.test(preparationSource),'Preparation discovery must remain navigation only');
const studyPlanSource=readFileSync('src/content/docs/study-plan/index.mdx','utf8');
assert.ok(studyPlanSource.indexOf('<FoundationStudyCards variant="plan" />')>=0&&studyPlanSource.indexOf('<FoundationPreparationDiscovery />')>studyPlanSource.indexOf('<FoundationStudyCards variant="plan" />'),'Free weekly resources precede optional product discovery');


// P3.4: research-product discovery is not a live launch or commercial entitlement.
const innovationAbout=html('/about-gohackerscloud/');
const innovationCards=articles(innovationAbout,'ghc-innovation-card');
assert.equal(innovationCards.length,2,'Exactly two innovation product cards');
for(const [id,status,destination] of [['studio','Restricted proof of concept','/ghc-labs/'],['voice','In development · restricted access','/curriculum/']]){
 const card=innovationCards.find(t=>attr(t.slice(0,t.indexOf('>')+1),'data-innovation-product')===id);
 assert.ok(card,'Missing innovation card '+id);
 assert.ok(card.includes(status),'Restricted product status missing '+id);
 same(links(card,'ghc-innovation-link'),[destination],'Only existing learning destination '+id);
 html(destination);
}
assert.ok(innovationAbout.includes('No purchase, beta enrollment or live product launch is offered through these cards.'));
for(const route of ['/','/curriculum/','/ghc-labs/'])assert.equal(articles(html(route),'ghc-innovation-card').length,0,'Keep research cards off learner conversion pages');
const innovationSource=readFileSync('src/components/FoundationInnovation.astro','utf8');
assert.ok(!/<script\b|<iframe\b|<form\b|\b(?:fetch|sendBeacon|localStorage|XMLHttpRequest)\b/.test(innovationSource),'No runtime, form or tracking integration');
assert.ok(!/https?:\/\//.test(innovationSource),'No external product launch destination before public release approval');


// P3.5: passive conversion annotations, not active analytics.
const conversionEventByDestination={
 '/ghc-labs/':'academy_discovery_click',
 'https://gohackerscloud.com/hands-on-cybersecurity-labs':'membership_options_click',
 'https://gohackerscloud.com/lab-015':'lab_demo_click',
 '/about-gohackerscloud/courses/':'course_discovery_click',
 '/about-gohackerscloud/test-engine/':'test_discovery_click',
 'https://www.gohackerscloud.org/courses':'course_catalog_click',
 'https://gohackerscloud.com/ghc-offers':'course_offers_click',
 'https://www.gohackerscloud.org/freetest':'free_test_listing_click',
};
for(const [route,expected] of [
 ['/',['academy_discovery_click','academy_discovery_click','membership_options_click','lab_demo_click','course_discovery_click','test_discovery_click']],
 ['/curriculum/',['academy_discovery_click','membership_options_click','lab_demo_click']],
 ['/ghc-labs/',['lab_demo_click']],
 ['/study-plan/',['course_discovery_click','test_discovery_click']],
 ['/about-gohackerscloud/courses/',['course_catalog_click','course_offers_click']],
 ['/about-gohackerscloud/test-engine/',['free_test_listing_click']],
]){
 const marked=tags(html(route),'a').filter(t=>attr(t,'data-ghc-conversion')!==undefined);
 same(marked.map(t=>attr(t,'data-ghc-conversion')),expected,'Exact passive conversion annotations '+route);
 for(const tag of marked)assert.equal(attr(tag,'data-ghc-conversion'),conversionEventByDestination[attr(tag,'href')],'Conversion intent must match destination '+route);
}
for(const name of ['FoundationAcademyDiscovery','FoundationLabDemo','FoundationPreparationDiscovery','GoHackersCloudOfferings','FoundationDiscoveryPanel']){
 const source=readFileSync('src/components/'+name+'.astro','utf8');
 assert.ok(!/<script\b|<iframe\b|<form\b|\b(?:fetch|sendBeacon|localStorage|XMLHttpRequest|dataLayer|gtag|fbq)\b/.test(source),'Measurement metadata must not activate collection '+name);
}
console.log('P3.5 passive conversion metadata checks passed; no analytics delivery or transaction verification is implied.');


// P4.1: validate the optional module-level learning state and generated controls.
const {emptyLearning,normalizeLearning,reviewModule,chooseModule,learningSummary,learningStorageKey}=await import('../src/data/foundation-local-learning.mjs');
assert.equal(learningStorageKey,'ghc-foundation-module-learning-v1','Separate from challenge storage');
assert.deepEqual(normalizeLearning(null),emptyLearning());
assert.deepEqual(normalizeLearning({version:2,reviewed:['01'],next:'03'}),emptyLearning());
assert.deepEqual(normalizeLearning({version:1,reviewed:['01','01','99',null],next:'https://other.example/'}),{version:1,reviewed:['01'],next:'00'});
let learning=reviewModule(emptyLearning(),'01',true);
learning=reviewModule(learning,'01',true);
assert.equal(learningSummary(learning).reviewed,1);
assert.equal(learningSummary(learning).percent,6);
assert.equal(learningSummary(chooseModule(learning,'03')).next.link,foundationModules.find(m=>m.id==='03').link);
assert.deepEqual(reviewModule(learning,'01',false),emptyLearning());
assert.deepEqual(chooseModule(emptyLearning(),'99'),emptyLearning());
assert.equal(learningSummary({version:1,reviewed:foundationModules.map(m=>m.id),next:'15'}).percent,100);
const localMarkup=html('/curriculum/');
const reviewInputs=tags(localMarkup,'input').filter(t=>attr(t,'data-review-module')!==undefined);
same(reviewInputs.map(t=>attr(t,'data-review-module')),foundationModules.map(m=>m.id),'Every module has one optional self-review control');
assert.ok(reviewInputs.every(t=>/\sdisabled(?:\s|=|>)/.test(t)),'Review controls remain disabled without JavaScript');
assert.equal(tags(localMarkup,'section').filter(t=>hasClass(t,'ghc-local-learning')).length,1);
assert.ok(localMarkup.includes('id="my-learning"'));
assert.ok(localMarkup.includes('data-learning-save')&&localMarkup.includes('data-learning-reset'));
assert.ok(localMarkup.includes('No account, automatic visit history, assessment results or server sync.'));
assert.equal(tags(html('/'),'section').filter(t=>hasClass(t,'ghc-local-learning')).length,0,'Module panel is curriculum only');
const localSource=readFileSync('src/components/FoundationLocalLearning.astro','utf8');
assert.ok(!/<iframe\b|<form\b|\b(?:fetch|sendBeacon|XMLHttpRequest|dataLayer|gtag|fbq)\b/.test(localSource),'No network collection or analytics from optional learning panel');
assert.ok(!localSource.includes('innerHTML'),'Stored values must not become HTML');
console.log('P4.1 module state and static control checks passed. Browser storage/interaction tests remain manual.');


// P4.2: resource reviews use a separate, validated storage record.
const {resourceReviewKey,normalizeResourceReview,setResourceReviewed,mergeResourceEdits}=await import('../src/data/foundation-resource-review.mjs');
assert.notEqual(resourceReviewKey,learningStorageKey);
assert.notEqual(resourceReviewKey,'ghc-foundation-seven-day-challenge-v1');
const validResourceIds=new Set(['lesson/a','lesson/b']);
assert.deepEqual(normalizeResourceReview({version:1,reviewed:['lesson/a','lesson/a','stale',null]},validResourceIds),{version:1,reviewed:['lesson/a']});
assert.deepEqual(normalizeResourceReview({version:2,reviewed:['lesson/a']},validResourceIds),{version:1,reviewed:[]});
assert.deepEqual(setResourceReviewed(null,'stale',true,validResourceIds),{version:1,reviewed:[]});
assert.deepEqual(setResourceReviewed({version:1,reviewed:['lesson/a']},'lesson/a',false,validResourceIds),{version:1,reviewed:[]});
assert.deepEqual(mergeResourceEdits({version:1,reviewed:['lesson/a']},new Map([['lesson/b',true]]),validResourceIds),{version:1,reviewed:['lesson/a','lesson/b']});
assert.deepEqual(mergeResourceEdits({version:1,reviewed:['lesson/a','lesson/b']},new Map([['lesson/a',false]]),validResourceIds),{version:1,reviewed:['lesson/b']});
const resourceInputs=tags(localMarkup,'input').filter(t=>attr(t,'data-resource-review')!==undefined);
const resourceLinks=links(localMarkup,'foundation-directory-link');
assert.ok(resourceInputs.length>0);
same(resourceInputs.map(t=>'/'+attr(t,'data-resource-review')+'/'),resourceLinks,'One review control per actual published resource');
assert.equal(new Set(resourceInputs.map(t=>attr(t,'data-resource-review'))).size,resourceInputs.length,'Unique resource IDs');
assert.ok(resourceInputs.every(t=>/\sdisabled(?:\s|=|>)/.test(t)&&attr(t,'aria-label')?.startsWith('Reviewed: ')),'Accessible controls disabled without JavaScript');
assert.equal(tags(localMarkup,'span').filter(t=>/\sdata-resource-module-count(?:\s|=|>)/.test(t)).length,foundationModules.length);
const resourceProgress=tags(localMarkup,'progress').find(t=>/\sdata-resource-progress(?:\s|=|>)/.test(t));
assert.equal(Number(attr(resourceProgress,'max')),resourceLinks.length,'Progress denominator derived from published resources');
assert.ok(localMarkup.includes('data-resource-save')&&localMarkup.includes('data-resource-clear'));
assert.equal(tags(html('/'),'input').filter(t=>attr(t,'data-resource-review')!==undefined).length,0,'Review controls remain on curriculum');
const resourceSource=readFileSync('src/components/FoundationLessonDirectory.astro','utf8');
assert.ok(!/<iframe\b|<form\b|\b(?:fetch|sendBeacon|XMLHttpRequest|dataLayer|gtag|fbq|innerHTML)\b/.test(resourceSource),'Resource review does not send or render saved data as HTML');
assert.ok(!resourceSource.includes(learningStorageKey),'Do not modify module review storage');
console.log('P4.2 resource review state and static controls passed; browser interactions require separate verification.');


// P4.3: manual bookmark and exact resource resume, isolated from all prior review records.
const {bookmarkStorageKey,normalizeBookmarks,editBookmark,selectNextResource,mergeBookmarkEdits}=await import('../src/data/foundation-bookmarks.mjs');
assert.notEqual(bookmarkStorageKey,learningStorageKey);
assert.notEqual(bookmarkStorageKey,resourceReviewKey);
assert.notEqual(bookmarkStorageKey,'ghc-foundation-seven-day-challenge-v1');
assert.deepEqual(normalizeBookmarks({version:1,bookmarks:['lesson/a','lesson/a','stale',null],next:'https://example.invalid/'},validResourceIds),{version:1,bookmarks:['lesson/a'],next:null});
assert.deepEqual(normalizeBookmarks({version:2,bookmarks:['lesson/a'],next:'lesson/b'},validResourceIds),{version:1,bookmarks:[],next:null});
let savedBookmarks=editBookmark(null,'lesson/a',true,validResourceIds);
assert.deepEqual(editBookmark(savedBookmarks,'lesson/a',true,validResourceIds),savedBookmarks);
assert.deepEqual(editBookmark(savedBookmarks,'stale',true,validResourceIds),savedBookmarks);
savedBookmarks=selectNextResource(savedBookmarks,'lesson/a',validResourceIds);
assert.deepEqual(selectNextResource(savedBookmarks,'stale',validResourceIds),savedBookmarks);
assert.deepEqual(mergeBookmarkEdits(savedBookmarks,new Map([['lesson/a',false],['lesson/b',true]]),undefined,validResourceIds),{version:1,bookmarks:['lesson/b'],next:'lesson/a'});
assert.deepEqual(mergeBookmarkEdits(savedBookmarks,new Map(),null,validResourceIds),{version:1,bookmarks:['lesson/a'],next:null});
assert.deepEqual(mergeBookmarkEdits(savedBookmarks,new Map(), 'lesson/b',validResourceIds),{version:1,bookmarks:['lesson/a'],next:'lesson/b'});
const bookmarkSelect=[...localMarkup.matchAll(/<select\b[^>]*>[\s\S]*?<\/select>/g)].map(m=>m[0]).find(t=>/\sdata-bookmark-select(?:\s|=|>)/.test(t.slice(0,t.indexOf('>')+1)));
assert.ok(bookmarkSelect,'Bookmark resource selector exists');
const bookmarkOptions=tags(bookmarkSelect,'option').map(t=>attr(t,'value')).filter(Boolean);
same(bookmarkOptions.map(id=>'/'+id+'/'),resourceLinks,'Bookmark options exactly match actual published resource routes');
assert.equal(new Set(bookmarkOptions).size,resourceLinks.length,'Each resource can be bookmarked exactly once');
assert.equal(tags(bookmarkSelect,'optgroup').length,foundationModules.length);
assert.ok(/\sdisabled(?:\s|=|>)/.test(bookmarkSelect.slice(0,bookmarkSelect.indexOf('>')+1)),'Selector is disabled without JavaScript');
assert.equal(tags(localMarkup,'div').filter(t=>hasClass(t,'ghc-bookmarks')).length,1);
assert.ok(localMarkup.includes('id="my-bookmarks"')&&localMarkup.includes('id="resource-review"'));
same(links(localMarkup,'ghc-learning-shortcut'),['#resource-review','#my-bookmarks','/7-day-challenge/'],'My learning dashboard shortcuts');
assert.ok(links(home).includes('/curriculum/#my-learning'),'Homepage dashboard entry');
assert.equal(tags(home,'div').filter(t=>hasClass(t,'ghc-bookmarks')).length,0,'No bookmark panel or storage controls on homepage');
const bookmarkSource=readFileSync('src/components/FoundationBookmarks.astro','utf8');
assert.ok(!/<iframe\b|<form\b|\b(?:fetch|sendBeacon|XMLHttpRequest|dataLayer|gtag|fbq|innerHTML)\b/.test(bookmarkSource),'Bookmarks are local only and use safe DOM rendering');
assert.ok(!bookmarkSource.includes(learningStorageKey)&&!bookmarkSource.includes(resourceReviewKey),'Preserve prior storage records');
assert.ok(bookmarkSource.includes('data-pagefind-ignore'),'Avoid duplicate indexed resource labels');
console.log('P4.3 bookmark state, exact resource inventory and dashboard navigation checks passed; browser interactions require separate verification.');


// P5.1: assert rendered semantics, not script selector occurrences.
for(const [tagName,marker] of [['strong','data-reviewed-count'],['strong','data-resource-count'],['p','data-bookmark-next-title'],['p','data-bookmark-announcement'],['p','data-module-count']]){
 const matching=tags(localMarkup,tagName).filter(tag=>new RegExp('\\s'+marker+'(?:\\s|=|>)').test(tag));
 assert.equal(matching.length,1,'Exactly one accessible status element: '+marker);
 assert.equal(attr(matching[0],'role'),'status');
 assert.equal(attr(matching[0],'aria-atomic'),'true');
}
for(const [id,label] of [['ghc-learning-progress','Modules self-reviewed out of sixteen'],['foundation-resource-progress','Published resources self-reviewed']]){
 const tag=tags(localMarkup,'progress').find(t=>attr(t,'id')===id);
 assert.ok(tag,'Progress indicator '+id);
 assert.equal(attr(tag,'aria-label'),label);
}
for(const [markup,action] of [[home,'Start this module'],[localMarkup,'Start learning']]){
 const moduleCards=tags(markup,'a').filter(t=>hasClass(t,'foundation-module-card'));
 assert.ok(moduleCards.length>0);
 for(const tag of moduleCards)assert.ok(attr(tag,'aria-label')?.startsWith(action+': Module '),'Accessible card name includes its visible action');
}
for(const id of ['my-learning','my-bookmarks','resource-review','ghc-learning-next','ghc-bookmark-select','ghc-learning-progress','foundation-resource-progress','foundation-module-search']){
 assert.equal([...localMarkup.matchAll(/\sid="([^"]+)"/g)].filter(m=>m[1]===id).length,1,'Unique owned control/anchor ID '+id);
}
assert.ok(bookmarkSource.includes('target.focus();else select.focus();'),'Restore focus after removing a bookmark');
assert.ok(bookmarkSource.includes('persist();render();select.focus();'),'Restore focus when clearing selected resource');
const accessibilityStyles=readFileSync('src/styles/landing-layout.css','utf8');
assert.ok(accessibilityStyles.includes('@media (forced-colors: active)')&&accessibilityStyles.includes('outline:3px solid Highlight'),'Forced-colors focus treatment');
assert.ok(accessibilityStyles.includes('@media (prefers-reduced-motion: reduce)'),'Motion preference treatment');
console.log('P5.1 targeted accessibility regression checks passed; actual assistive technology and visual tests remain manual.');


// P5.3: hidden resume link has a safe static destination even before selection.
const resumeAnchor=tags(localMarkup,'a').find(t=>/\sdata-bookmark-resume(?:\s|=|>)/.test(t));
assert.ok(resumeAnchor,'Resume anchor exists');
assert.equal(attr(resumeAnchor,'href'),'#lesson-directory');
assert.ok(/\shidden(?:\s|=|>)/.test(resumeAnchor),'Resume link remains hidden until explicitly selected');
assert.ok(localMarkup.includes('id="lesson-directory"'));
assert.ok(bookmarkSource.includes("resume.href=selected?selected.href:'#lesson-directory';"),'Restore safe fallback when clearing the selection');
console.log('P5.3 resume fallback and previous learner regressions passed.');
