import {foundationStudyWeeks,foundationCoreJourney} from '../src/data/foundation-study-cards.mjs';
import {foundationSidebar,sidebarLinks} from '../src/data/foundation-sidebar.mjs';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {foundationPortfolioProjects,foundationPortfolioURL} from '../src/data/foundation-portfolio-projects.mjs';
import {foundationModules} from '../src/data/foundation-modules.mjs';
import {ghcExploreGroups,ghcExploreRoutes} from '../src/data/ghc-explore-navigation.mjs';
const read=path=>readFileSync(path,'utf8');
const built=route=>{
  const path=join('dist',route.replace(/^\/+/,''),'index.html');
  assert.ok(existsSync(path),'Missing public page '+route);
  return read(path);
};

const splash=[['/','src/content/docs/index.mdx']];
for(const [route,file] of splash){
  const mdx=read(file);
  assert.match(mdx,/^template:\s*splash\s*$/m,'Expected public landing page '+route);
  const html=built(route);
  assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1,
    'Landing page should have exactly one title '+route);
  assert.ok(html.includes('name="description"'),'SEO description missing '+route);
}
const files=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
  const file=join(dir,e.name);
  return e.isDirectory()?files(file):/\.mdx$/.test(e.name)?[file]:[];
});
assert.equal(files('src/content/docs').filter(file=>/^template:\s*splash\s*$/m.test(read(file))).length,
  splash.length,'Review new splash pages before changing widths');

// Studio preview is a sidebar-preserving, non-executing learning guide.
const studioSource=read('src/content/docs/studio/index.mdx');
const studioHtml=built('/studio/');
assert.ok(!/^template:\s*splash\s*$/m.test(studioSource));
assert.ok(/<html\b[^>]*\bdata-has-sidebar\b/.test(studioHtml),
  'Studio preview must preserve Foundation sidebar');
assert.ok(studioHtml.includes('ghc-explore-width-marker'));
assert.equal((studioHtml.match(/<h1(?:\s|>)/g)||[]).length,1);
assert.ok(built('/').includes('href="/studio/"'));
assert.match(studioSource,/^title: GHC Studio$/m);
assert.ok(studioHtml.includes('Complete GHC Studio simulation catalogue'));
assert.ok(studioHtml.includes('Simulation only. Fictional evidence'));
assert.ok(!studioSource.includes('studio-preview'),'Remove duplicate legacy preview');
assert.ok(!/<(?:script|iframe|form|input|button)\b/i.test(studioSource));
assert.ok(!/\b(?:fetch|WebSocket|XMLHttpRequest|sendBeacon)\s*\(/.test(studioSource));
// PR65: simulator is a bounded in-memory state machine; retain static preview checks.
const simulatorSource=read('src/components/FoundationStudioSimulator.astro');
assert.ok(studioSource.includes('<FoundationStudioSimulator />'));
assert.ok(studioHtml.includes('ghc-studio-simulator') && studioHtml.includes('Simulation progress'));
assert.ok(sidebarLinks().includes('/studio/'));
assert.ok(!/\b(?:fetch|WebSocket|XMLHttpRequest|sendBeacon|eval|Function)\s*\(/.test(simulatorSource));
assert.ok(!/\b(?:localStorage|sessionStorage|indexedDB|innerHTML)\b/.test(simulatorSource));
assert.ok(!/<(?:iframe|form)\b/i.test(simulatorSource));
const studioInputs=[...simulatorSource.matchAll(/<input\b[^>]*>/g)].map(m=>m[0]);
assert.equal(studioInputs.length,1);
assert.ok(studioInputs[0].includes('type="search"')&&studioInputs[0].includes('data-search'));
for(const marker of ['data-home-view','data-catalogue-view','data-learning-view','data-workspace-view','data-search','data-catalogue-count'])assert.ok(studioHtml.includes(marker));
assert.ok(/<section[^>]*data-workspace-view[^>]*\bhidden\b/.test(studioHtml),'Workspace is hidden until a mission opens');
assert.ok(/<section[^>]*data-learning-view[^>]*\bhidden\b/.test(studioHtml),'Learning dashboard opens on demand');
assert.ok(simulatorSource.includes("this.changeView('workspace')")&&simulatorSource.includes('this.renderCatalogue()'));
assert.ok(simulatorSource.includes("this.view==='workspace'")&&simulatorSource.includes('row.hidden=!visible'));
const workspaceSource=simulatorSource.split('<section data-workspace-view')[1].split('</ghc-studio-simulator>')[0];
assert.ok(!workspaceSource.includes('data-mission=')&&!workspaceSource.includes('data-search'),'Workspace must not duplicate the catalogue');
const missionSource=read('src/data/foundation-studio-missions.mjs');
assert.ok(simulatorSource.includes('advance(state,') && simulatorSource.includes('assessAnswer(state,') &&
  simulatorSource.includes('node.textContent=value'));
assert.ok(!/\b(?:fetch|WebSocket|XMLHttpRequest|sendBeacon|eval|Function)\s*\(/.test(missionSource));
const {missions,initialProgress,advance,assessAnswer,score}=await import('../src/data/foundation-studio-missions.mjs');
assert.deepEqual(missions.map(m=>m.id),['dependency','container','pipeline','secrets','sbom','iam','s3','ec2','cloudtrail','cloud-posture','pod','rbac','network','k8s-secrets','admission']);
for(const track of ['devsecops','cloud','kubernetes']){
 assert.equal(missions.filter(m=>m.track===track).length,5);
 assert.ok(studioHtml.includes('data-track="'+track+'"'));
}
const {summarize,completionText}=await import('../src/data/foundation-studio-learning.mjs');
const trackProgress=initialProgress();
assert.equal(summarize(trackProgress).total,15);
assert.equal(summarize(trackProgress).objectives,0);
for(const m of missions.filter(m=>m.track==='cloud')){
 let state=trackProgress[m.id];
 for(let i=0;i<3;i++)state=advance(state,i);
 trackProgress[m.id]=assessAnswer(state,m.correct);
}
const trackSummary=summarize(trackProgress);
assert.equal(trackSummary.assessed,5);
assert.equal(trackSummary.objectives,15);
assert.equal(trackSummary.correct,5);
assert.equal(trackSummary.tracks.find(t=>t.id==='cloud').achievement,'Cloud Security Explorer');
assert.equal(trackSummary.tracks.find(t=>t.id==='devsecops').assessed,0);
assert.match(completionText(trackProgress),/not a certificate or verified credential/);
assert.match(completionText(trackProgress),/Cloud Security: 5\/5 assessed/);
const progress=initialProgress();
for(const m of missions){
  assert.equal(m.files.length,3);
  assert.equal(m.steps.length,3);
  assert.equal(m.options.length,3);
  assert.ok(m.hint&&m.explanation&&Number.isInteger(m.correct)&&m.correct>=0&&m.correct<3);
  const start=progress[m.id];
  assert.equal(advance(start,1),start,'Cannot skip objectives');
  assert.equal(assessAnswer(start,m.correct),start,'Cannot answer early');
  assert.equal(advance(start,-1),start);
  assert.equal(advance(start,0.5),start);
  let state=start;
  for(let i=0;i<3;i++)state=advance(state,i);
  assert.equal(state.stage,3);
  assert.equal(advance(state,3),state);
  assert.equal(assessAnswer(state,3),state);
  assert.equal(score(m,assessAnswer(state,(m.correct+1)%3)),0);
  const answered=assessAnswer(state,m.correct);
  assert.equal(score(m,answered),1);
  assert.equal(assessAnswer(answered,(m.correct+1)%3),answered);
  assert.equal(progress[m.id].stage,0,'Progress transition must not mutate original');
  assert.ok(studioHtml.includes('data-mission="'+m.id+'"'));
}
progress.dependency=advance(progress.dependency,0);
assert.equal(progress.container.stage,0,'Challenge progress must remain independent');
const allComplete=initialProgress();
for(const m of missions){let state=allComplete[m.id];for(let i=0;i<3;i++)state=advance(state,i);allComplete[m.id]=assessAnswer(state,m.correct);}
assert.equal(summarize(allComplete).objectives,45);
assert.equal(summarize(allComplete).correct,15);
assert.equal(summarize(allComplete).next,null);
assert.equal(summarize(allComplete).achievement,'GHC Studio Simulation Explorer');
assert.ok(simulatorSource.includes('@media(max-width:40rem)'));

// Every Explore sidebar destination must use the Academy-aligned canvas.
// All 17 original Explore destinations retain Starlight's sidebar and
// explicitly opt in to the 78rem Explore canvas. Four stage guides also opt in.
const sidebarConfig=read('astro.config.mjs');
assert.ok(sidebarConfig.includes('sidebar: foundationSidebar'));
for(const route of ['/explore/',...ghcExploreRoutes])assert.ok(sidebarLinks().includes(route),'Missing original Explore route: '+route);
assert.equal(ghcExploreGroups.length,4,'Explore overview should offer four navigation categories');
assert.equal(ghcExploreRoutes.length,16,'All sixteen original Explore routes must be retained');
const exploreRoutes=['/explore/',...ghcExploreRoutes];
const markedExploreGuides=new Map([
  ['/','src/content/docs/index.mdx'],
  ['/start-here/','src/content/docs/start-here.mdx'],
  ['/paths/students/','src/content/docs/paths/students.mdx'],
  ['/paths/professionals/','src/content/docs/paths/professionals.mdx'],
  ['/study-plan/','src/content/docs/study-plan/index.mdx'],
  ['/ghc-labs/','src/content/docs/ghc-labs/index.mdx'],
  ['/curriculum/','src/content/docs/curriculum/index.mdx'],
  ['/portfolio/','src/content/docs/portfolio/index.mdx'],
  ['/explore/','src/content/docs/explore/index.mdx'],
  ['/core-it-devops/','src/content/docs/core-it-devops/index.mdx'],
  ['/7-day-challenge/','src/content/docs/7-day-challenge.mdx'],
  ['/about-gohackerscloud/','src/content/docs/about-gohackerscloud/index.mdx'],
  ['/about-gohackerscloud/catalog/','src/content/docs/about-gohackerscloud/catalog.mdx'],
  ['/about-gohackerscloud/courses/','src/content/docs/about-gohackerscloud/courses.mdx'],
  ['/about-gohackerscloud/test-engine/','src/content/docs/about-gohackerscloud/test-engine.mdx'],
  ['/about-gohackerscloud/cybersecurity-services/','src/content/docs/about-gohackerscloud/cybersecurity-services.mdx'],
  ['/about-gohackerscloud/lab-directory/','src/content/docs/about-gohackerscloud/lab-directory.mdx'],
]);
const splashRoutes=new Set(splash.map(([route])=>route));
assert.equal(new Set(exploreRoutes).size,17,'Explore navigation must cover all 16 original routes plus the overview');
for(const route of exploreRoutes){
  assert.ok(splashRoutes.has(route)||markedExploreGuides.has(route),
    'Missing Academy-width coverage for Explore page '+route);
  const html=built(route);
  if(markedExploreGuides.has(route)){
    const file=markedExploreGuides.get(route);
    assert.ok(read(file).includes('class="ghc-explore-width-marker"')||
      read(file).includes('ghc-explore-width-marker'),
      'Guide must explicitly opt in to wide landing canvas '+route);
    assert.ok(html.includes('ghc-explore-width-marker'),
      'Width marker must render on Explore guide '+route);
  }
}
assert.ok(!built('/foundation/gohackerscloud-foundation/01-it-fundamentals/01-computer-hardware/')
  .includes('ghc-explore-width-marker'),
  'Original technical lessons must not inherit the Explore width marker');

// New navigation is a guide before technical lessons, not a replacement for lessons.
const newStageRoutes=[
  ['/learning-stages/','src/content/docs/learning-stages/index.mdx','all',16],
  ['/learning-stages/core/','src/content/docs/learning-stages/core/index.mdx','core',7],
  ['/learning-stages/security/','src/content/docs/learning-stages/security/index.mdx','security',5],
  ['/learning-stages/professional/','src/content/docs/learning-stages/professional/index.mdx','professional',4],
];
for(const [route,file,stage,expected] of newStageRoutes){
 const page=built(route);
 const source=read(file);
 assert.ok(page.includes('data-has-sidebar')&&page.includes('ghc-stage-guide-marker')&&
  source.includes('<FoundationLearningStageHub stage="'+stage+'" />'),
  'Each learning stage route must retain the sidebar and its stage module component: '+route);
 assert.equal([...page.matchAll(/class="([^"]*)"/g)].filter(([,classes])=>
  classes.split(/\s+/).includes('ghc-stage-module')).length,expected,
  'Stage page must show exact published module inventory: '+route);
 for(const nav of newStageRoutes)
  assert.ok(page.includes('href="'+nav[0]+'"'),
   'All stage guides must link to their siblings: '+route+' to '+nav[0]);
}
const learningLinks=sidebarLinks(foundationSidebar[1].items);
for(const [route] of newStageRoutes)assert.ok(learningLinks.includes(route),'Stage guide missing from Learning Tracks: '+route);
for(const module of foundationModules)assert.ok(learningLinks.includes(module.link),'Module missing from Learning Tracks: '+module.id);
const stageOverview=built('/learning-stages/');
for(const module of foundationModules){
 assert.ok(stageOverview.includes('href="'+module.link+'"') &&
  stageOverview.includes('href="/curriculum/#module-'+module.id+'"'),
  'Stage overview must retain the real first lesson and full module syllabus: '+module.id);
 built(module.link);
}


const freeFoundationStudyPages=[
  ['/start-here/','src/content/docs/start-here.mdx'],
  ['/curriculum/','src/content/docs/curriculum/index.mdx'],
  ['/core-it-devops/','src/content/docs/core-it-devops/index.mdx'],
  ['/7-day-challenge/','src/content/docs/7-day-challenge.mdx'],
  ['/study-plan/','src/content/docs/study-plan/index.mdx'],
];
const studyNavSource=read('src/components/FoundationStudyNavigation.astro');
assert.ok(studyNavSource.includes("ghcExploreGroups.find(group=>group.id==='foundation')") &&
  studyNavSource.includes('@media(max-width:44rem)'),
  'Five-page nav must use the shared Foundation category list and wrap on phones');
for(const [current,filename] of freeFoundationStudyPages){
  const document=built(current);
  const source=read(filename);
  assert.ok(!/^template:\s*splash\s*$/m.test(source),
    'Free Foundation study pages must not hide the persistent sidebar: '+current);
  assert.ok(document.includes('data-has-sidebar'),
    'Free Foundation study page must retain the Starlight sidebar: '+current);
  assert.ok(source.includes('ghc-explore-width-marker'),
    'Each free study page must keep the original wide Explore canvas marker: '+current);
  assert.ok(source.includes('<FoundationStudyNavigation current="'+current+'" />'),
    'Study page must mount the common five-link navigator: '+current);
  assert.ok(document.includes('ghc-study-navigation') &&
    document.includes('aria-current="page"'),
    'Study page must show the shared navigator and its active state: '+current);
  for(const [href] of freeFoundationStudyPages){
    assert.ok(document.includes('href="'+href+'"'),
      'Study page must link to its sibling route '+href+' from '+current);
  }
  assert.ok(document.includes('href="/explore/"')&&document.includes('href="/"'),
    'Study pages must offer Explore Overview and Foundation Home breadcrumbs: '+current);
}
const challengeLayout=read('src/components/FoundationChallengeLayout.astro');
assert.ok(challengeLayout.includes('container-type:inline-size') &&
  challengeLayout.includes('@container (max-width:72rem)') &&
  challengeLayout.includes('data-challenge-rail-count'),
  '7-Day quiz companion must fit the remaining reading canvas beside navigation sidebars');



const css=read('src/styles/landing-layout.css');
const config=read('astro.config.mjs');
assert.ok(config.includes("'./src/styles/landing-layout.css'"),'Missing Foundation layout CSS');
assert.ok(css.includes('body:has(.foundation-hero)'),'Flagship homepage selector must remain present');
assert.ok(css.includes('body:has(.ghc-about-lead)'),'Academy-style width must include About');
assert.ok(css.includes('--sl-content-width: 78rem'),
  "Public Foundation landing pages should share Academy's 78rem canvas");
assert.ok(!css.includes('max-width: min(100%, 60rem)'),
  'The prior 60rem hard cap must not restrict public landing pages');
assert.ok(css.includes('html:not([data-has-sidebar]) .content-panel > .sl-container') &&
  css.includes('body:has(.ghc-explore-width-marker) .content-panel > .sl-container'),
  'Wider Foundation canvas must remain scoped to splash pages and marked Explore guides');
assert.ok(css.includes('max-width: min(100%, 78rem)'),
  "Starlight public content container must match the Academy's 78rem width");
assert.ok(css.includes('.content-panel > .sl-container') && css.includes('margin-inline: auto'),
  'Wide Foundation landing content must remain centered');
assert.ok(!/\.content-panel \.sl-container,\s*body:has\(\.ghc-study-plan-marker\) \.content-panel \.sl-container\s*\{\s*min-width:\s*0;\s*max-width:\s*100%/.test(css),
  'Do not reintroduce a max-width:100% override on Starlight sl-container');
assert.ok(!css.includes('88rem'),'Reject the oversized PR #19 desktop layout');
assert.ok(css.includes('html:not([data-has-sidebar]) body'),
  'Every public splash page must use Academy width');
assert.ok(css.includes('body:has(.ghc-explore-width-marker)'),
  'Four Explore guidance pages must share Academy width without widening technical lessons');
assert.ok(css.includes('overscroll-behavior-x: contain'),
  'Wide public tables must scroll locally rather than overflow the viewport');
assert.ok(read('src/content/docs/study-plan/index.mdx').includes('ghc-study-plan-marker'),
  'Study Plan must retain its original styling marker');
assert.ok(css.includes('max-width: 70ch'),
  'Long paragraph lines must remain readable on wide hero pages');
assert.ok(css.includes('@media (max-width: 48rem)'),'Mobile layout fallback is required');

const compiledCss=readdirSync('dist/_astro',{recursive:true})
  .filter(f=>f.endsWith('.css')).map(f=>read(join('dist/_astro',f))).join('\n');
assert.ok(compiledCss.includes('78rem')&&compiledCss.includes('foundation-hero')&&
  compiledCss.includes('ghc-about-lead'),
  'Academy-style shared width must compile into the actual CSS assets');

const h1=html=>(html.match(/<h1(?:\s|>)/g)||[]).length;
const cards=(html,name)=>(html.match(new RegExp('class="[^"]*\\b'+name+'\\b[^"]*"','g'))||[]).length;
const home=built('/');
const foundationHomeHero=read('src/components/FoundationHero.astro');
assert.ok(/^template:\s*splash\s*$/m.test(read('src/content/docs/index.mdx')) &&
  !/<html\b[^>]*\bdata-has-sidebar\b/.test(home) && home.includes('ghc-foundation-home-marker'),
  'Only Foundation Home uses the approved sidebar-free splash and 78rem canvas');
for(const route of exploreRoutes.filter(route=>route!=='/')){
  assert.ok(/<html\b[^>]*\bdata-has-sidebar\b/.test(built(route)), 'Non-home Explore sidebar must remain: '+route);
}
assert.ok(foundationHomeHero.includes('container-type:inline-size') &&
  foundationHomeHero.includes('@container (max-width:62rem)') &&
  foundationHomeHero.includes('foundation-hero-graphic'),
  'Foundation hero must stack gracefully at narrow content widths');
const homeSource=read('src/content/docs/index.mdx');
const homeCards=read('src/components/FoundationHomeCards.astro');
for(const marker of ['<FoundationHero />','<FoundationAudiencePaths />',
 '<FoundationModuleExplorer featured={true} />',
 '<FoundationHomeCards variant="evidence" />',
 '<FoundationHomeCards variant="pathways" />',
 '<FoundationHomeCards variant="portfolio" />',
 '<FoundationResourceHub />','<GoHackersCloudOfferings />']){
  assert.ok(homeSource.includes(marker),'Homepage section missing: '+marker);
}
assert.equal(cards(home,'ghc-home-exercise'),3,'Exactly three hands-on lesson cards');
assert.equal(cards(home,'ghc-home-path'),4,'Exactly four learning-plan cards');
assert.equal(cards(home,'ghc-home-portfolio-feature'),1,'Portfolio featured card missing');
assert.equal(cards(home,'ghc-home-portfolio-next'),1,'Portfolio quick-project links missing');
assert.equal(cards(home,'foundation-resource-card'),6,'Keep six balanced resource cards');
for(const route of [
 '/foundation/gohackerscloud-foundation/01-it-fundamentals/01-computer-hardware/',
 '/foundation/gohackerscloud-foundation/02-networking-fundamentals/01-networking-basics/',
 '/foundation/gohackerscloud-foundation/08-cybersecurity-fundamentals/01-security-mindset/',
 '/core-it-devops/','/study-plan/','/paths/students/','/paths/professionals/',
 '/portfolio/','/portfolio/projects/system-architecture/','/portfolio/projects/cloud-iam-review/'
]){
  assert.ok(home.includes('href="'+route+'"'),'Missing free homepage destination '+route);
  built(route);
}
assert.ok(home.includes('data-module-count="4"')&&home.includes('data-module-count="2"'),
  'Preserve balanced 4 Core and 2 Cloud/Security module rows');
assert.ok(homeCards.includes('grid-template-columns:repeat(3,minmax(0,1fr))')&&
  homeCards.includes('@media(max-width:42rem)'),
  'Practical cards must stack at smaller viewport widths');
assert.ok(!/\b(?:fetch|sendBeacon|XMLHttpRequest)\s*\(/.test(homeCards),
  'Learning cards must be links without collecting learner information');

const about=built('/about-gohackerscloud/');
const aboutSource=read('src/content/docs/about-gohackerscloud/index.mdx');
const aboutCards=read('src/components/FoundationAboutCards.astro');
const lead=read('src/components/FoundationAboutLead.astro');
const aboutDiagram=read('src/components/FoundationAboutDiagram.astro');
const catalogHero=read('src/components/FoundationCatalogHero.astro');
assert.equal(h1(about),1);
assert.ok(aboutSource.includes('title: "About GoHackersCloud"'),
  'About needs concise Starlight page title');
assert.ok(aboutSource.includes('<FoundationAboutLead />'),
  'Keep the useful About overview and free first-step panel');
assert.ok(aboutSource.includes('<FoundationAboutCards variant="journey" />'),
  'About should explain the five learning stages with actionable cards');
assert.ok(aboutSource.includes('<FoundationAboutCards variant="websites" />'),
  'About should include navigable official site/resource cards');
assert.equal(cards(about,'ghc-method-card'),5,'Five learning-stage cards required');
assert.equal(cards(about,'ghc-site-card'),6,'Six official destination cards required');
assert.ok(aboutCards.includes('grid-template-columns:repeat(6,minmax(0,1fr))'),
  'Five steps must balance across a 3+2 desktop grid');
assert.ok(aboutCards.includes('@media(max-width:39rem)'),
  'About links and learning stages must stack on narrow screens');
assert.ok(lead.includes('@media(max-width:58rem)'),
  'Existing About introduction must stack below tablet widths');
assert.ok(lead.includes('grid-template-rows:2.1rem minmax(2.1rem,auto)'),
  'About numeric facts must align numbers and labels into common rows');
assert.ok(aboutDiagram.includes('grid-template-columns:minmax(0,1fr)') &&
  aboutDiagram.includes('grid-template-columns:repeat(2,minmax(0,1fr))'),
  'About ecosystem diagram must use available reading width and balance companion cards');
assert.ok(catalogHero.includes('grid-template-rows:2rem minmax(2.5rem,auto)'),
  'Catalog metric cards must align counts and labels');
assert.ok(css.includes('body:has(.ghc-about-lead) .sl-markdown-content > h2') &&
  css.includes('body:has(.ghc-catalog-hero) .sl-markdown-content > h2'),
  'Showcase heading spacing must remain scoped away from lessons');
assert.equal((about.match(/<pre[^>]*\bclass="[^"]*\bmermaid\b[^"]*"/g)||[]).length,1,
  'Existing ecosystem Mermaid diagram must be retained');
for(const route of ['/start-here/','/7-day-challenge/','/portfolio/',
 '/about-gohackerscloud/catalog/','/about-gohackerscloud/courses/','/ghc-labs/']){
  assert.ok(about.includes('href="'+route+'"'),'About lost important route '+route);
}
assert.ok(about.includes('https://www.gohackerscloud.org/courses')&&
  about.includes('https://gohackerscloud.com/cybersecurity-services')&&
  about.includes('https://academy.gohackerscloud.com/'),
  'About must retain verified official course, services and Academy destinations');

for(const route of ['/curriculum/','/ghc-labs/','/7-day-challenge/','/portfolio/',
 '/about-gohackerscloud/catalog/']){
  assert.equal(h1(built(route)),1,'Keep Starlight H1 on '+route);
}
// PR 2: discovery panels must render on only the selected learning-product
// pages; preserve page headings, canonical links and noninteractive disclaimers.
const discovery=read('src/components/FoundationDiscoveryPanel.astro');
assert.ok(discovery.includes('@media(max-width:50rem)') &&
  discovery.includes('@media(max-width:38rem)'),
  'Discovery banners and resource cards must stack on tablet/mobile');
assert.ok(discovery.includes('grid-template-columns:repeat(3,minmax(0,1fr))'),
  'Discovery cards should form a balanced desktop row');
assert.ok(!['fetch(', 'sendBeacon(', 'XMLHttpRequest('].some(call => discovery.includes(call)),
  'Discovery navigation must not collect learner data');
for(const [route,variant,expectedLink] of [
  ['/about-gohackerscloud/courses/','courses','https://www.gohackerscloud.org/courses'],
  ['/about-gohackerscloud/test-engine/','tests','https://www.gohackerscloud.org/freetest'],
]){
  const html=built(route);
  const mdx=read('src/content/docs'+route.slice(0,-1)+'.mdx');
  assert.ok(mdx.includes('<FoundationDiscoveryPanel variant="'+variant+'" />'),
    'Expected contextual panel on '+route);
  assert.ok(html.includes('ghc-discovery--'+variant),
    'Discovery panel missing from built route '+route);
  const exactDiscoveryCards=[...html.matchAll(/<a\b[^>]*class="([^"]*)"/g)]
    .filter(([,classes])=>classes.split(/\s+/).includes('ghc-discovery-card'));
  assert.equal(exactDiscoveryCards.length,3,
    'Exactly three navigable resource cards expected on '+route);
  assert.ok(html.includes(expectedLink),
    'Canonical current resource destination missing on '+route);
  assert.equal(h1(html),1,'Discovery panel must not create another H1 on '+route);
}
assert.ok(!built('/').includes('ghc-discovery--tests') &&
  !built('/about-gohackerscloud/').includes('ghc-discovery--courses'),
  'Discovery banners must remain limited to their intended pages');

// P3: Validate contextual panels, exact nav cards, and 7 accessible
// directory anchors. Never confuse curriculum documents with live lab slots.
const p3Panel=read('src/components/FoundationExperiencePanel.astro');
const p3DirectoryNav=read('src/components/FoundationLabDirectoryNav.astro');
const p3TrackDirectory=read('src/components/GhcLabsTrackDirectory.astro');
const p3ModuleExplorer=read('src/components/FoundationModuleExplorer.astro');
const p3LabMdx=read('src/content/docs/ghc-labs/index.mdx');
const p3ServiceMdx=read('src/content/docs/about-gohackerscloud/cybersecurity-services.mdx');
const p3DirectoryMdx=read('src/content/docs/about-gohackerscloud/lab-directory.mdx');
const exactAnchors=(html,className)=>[...html.matchAll(/<a\b[^>]*class="([^"]*)"/g)]
  .filter(([,classList])=>classList.split(/\s+/).includes(className));
assert.ok(p3Panel.includes('@media(max-width:50rem)') &&
  p3Panel.includes('@media(max-width:38rem)'),
  'P3 panels and card navigation must stack responsively');
assert.ok(p3LabMdx.includes('<GhcLabsHubNav />') &&
  p3ServiceMdx.includes('<FoundationExperiencePanel variant="services" />'),
  'Labs should use its dedicated navigation hub and Services its scoped contextual panel');
for(const [route,variant,cta] of [
  ['/about-gohackerscloud/cybersecurity-services/','services','https://gohackerscloud.com/contact-gohackerscloud'],
]){
  const html=built(route);
  assert.ok(html.includes('ghc-experience--'+variant) && html.includes(cta),
    'P3 discovery and correct official link missing from '+route);
  assert.equal(exactAnchors(html,'ghc-experience-card').length,3,
    'Exactly three navigable cards required on '+route);
  assert.equal(h1(html),1,'Panel must not create a duplicate title on '+route);
}
const p3LabHtml=built('/about-gohackerscloud/lab-directory/');
const labSectionIds=[
  'lab-section-ceh','lab-section-webapp','lab-section-api',
  'lab-section-network','lab-section-oscp','lab-section-aws','lab-section-projects'
];
assert.ok(p3DirectoryMdx.includes('<FoundationLabDirectoryNav />'),
  'Lab Directory category navigation component missing');
assert.equal(exactAnchors(p3LabHtml,'ghc-lab-index-link').length,7,
  'Expected seven Lab Directory category jump links');
for(const id of labSectionIds){
  assert.ok(p3DirectoryMdx.includes('id="'+id+'"') &&
    p3LabHtml.includes('id="'+id+'"') && p3LabHtml.includes('href="#'+id+'"'),
    'Lab Directory section link or anchor missing: '+id);
}
assert.ok(p3DirectoryNav.includes('90 dedicated curriculum documents') &&
  p3LabHtml.includes('not necessarily a unique hosted environment'),
  'Lab directory must distinguish documents from active environments');
assert.ok(p3TrackDirectory.includes('grid-template-columns:repeat(2,minmax(0,1fr))') &&
  p3ModuleExplorer.includes('grid-template-columns:repeat(2,minmax(0,1fr))'),
  'Track and module cards must use balanced two-column desktop grids');
const labsHub=built('/ghc-labs/');
const labsHubComponent=read('src/components/GhcLabsHubNav.astro');
assert.ok(!/^template:\s*splash\s*$/m.test(p3LabMdx) &&
  p3LabMdx.includes('ghc-explore-width-marker') && labsHub.includes('data-has-sidebar'),
  'Labs overview must retain its sidebar and the wider Explore layout marker');
assert.equal(exactAnchors(labsHub,'ghc-labs-hub-card').length,6,
  'Labs landing must offer six practical navigation cards');
assert.ok(labsHubComponent.includes('grid-template-columns:repeat(2,minmax(0,1fr))') &&
  labsHubComponent.includes('@media(max-width:39rem)'),
  'Labs overview navigation cards must be responsive');
for(const route of ['/ghc-labs/how-it-works/','/ghc-labs/track-selection/',
 '/ghc-labs/instructor-demo/','/ghc-labs/faq/']){
  assert.ok(built(route).includes('href="/ghc-labs/"'),
    'Lab detail page must have a clear return-to-hub link: '+route);
}
assert.equal(exactAnchors(built('/ghc-labs/'),'ghc-labs-track-card').length,13,
  'All 13 Academy tracks must remain navigable');
assert.equal(exactAnchors(built('/curriculum/'),'foundation-module-card').length,16,
  'All 16 free Foundation modules must remain navigable');
const portfolioHub=built('/portfolio/');
const curriculumHub=built('/curriculum/');
const portfolioMDX=read('src/content/docs/portfolio/index.mdx');
const curriculumMDX=read('src/content/docs/curriculum/index.mdx');
assert.ok(!/^template:\\s*splash\\s*$/m.test(portfolioMDX) &&
  !/^template:\\s*splash\\s*$/m.test(curriculumMDX) &&
  portfolioHub.includes('ghc-portfolio-hub-marker') &&
  curriculumHub.includes('ghc-curriculum-hub-marker') &&
  portfolioHub.includes('data-has-sidebar') && curriculumHub.includes('data-has-sidebar'),
  'Portfolio and Curriculum landing hubs must retain sidebar and scoped Explore width');
assert.ok(portfolioMDX.includes('<FoundationPortfolioHubNav />') &&
  curriculumMDX.includes('<FoundationLessonHubNav />') &&
  curriculumMDX.includes('<FoundationModuleExplorer />') &&
  curriculumMDX.includes('<FoundationLessonDirectory />'),
  'Hubs must retain their detailed content, searchable modules and full lesson directory');
assert.equal([...portfolioHub.matchAll(/class="([^"]*)"/g)].filter(([,value])=>value.split(/\s+/).includes('ghc-portfolio-project-card')).length,6,
  'Portfolio hub must present exactly six grouped cards');
assert.equal([...curriculumHub.matchAll(/class="([^"]*)"/g)].filter(([,value])=>value.split(/\s+/).includes('foundation-directory-module')).length,16,
  'Curriculum must retain all 16 real lesson-list accordions');
assert.ok(curriculumHub.includes('id="lesson-directory"') &&
  curriculumHub.includes('id="foundation-modules"'),
  'Curriculum module explorer and full lesson syllabus must have stable jump targets');
const portfolioData=read('src/data/foundation-portfolio-projects.mjs');
assert.ok(learningLinks.includes('/curriculum/#lesson-directory'),'Full lesson directory must remain accessible');
const portfolioGroup=foundationSidebar[2].items.find(group=>group.label==='Portfolio Projects');
assert.ok(portfolioData.includes('export const foundationPortfolioProjects')&&portfolioGroup?.items,'Portfolio metadata and navigation are required');
for(const project of foundationPortfolioProjects)assert.ok(sidebarLinks(portfolioGroup.items).includes(foundationPortfolioURL(project.id)),'Missing portfolio project: '+project.id);
assert.equal(foundationPortfolioProjects.length,6,'Expect six documented Foundation portfolio exercises');
for(const [i,project] of foundationPortfolioProjects.entries()){
  const route=foundationPortfolioURL(project.id);
  const detail=built(route);
  assert.ok(portfolioHub.includes('href="'+route+'"'),
    'Portfolio hub must link to every real project: '+project.id);
  assert.ok([...detail.matchAll(/class="([^"]*)"/g)].some(([,value])=>value.split(/\s+/).includes('ghc-portfolio-project-nav')) &&
    detail.includes('href="/portfolio/"'),
    'Project details must preserve return navigation: '+project.id);
  assert.ok(detail.includes('PROJECT '+project.number+' OF 06'),
    'Project details must show correct sequence position: '+project.id);
  if(i>0)assert.ok(detail.includes('href="'+foundationPortfolioURL(foundationPortfolioProjects[i-1].id)+'"'),
    'Project previous route is missing: '+project.id);
  if(i<foundationPortfolioProjects.length-1)
    assert.ok(detail.includes('href="'+foundationPortfolioURL(foundationPortfolioProjects[i+1].id)+'"'),
      'Project next route is missing: '+project.id);
}
assert.equal(foundationModules.length,16,'Foundation module catalogue must remain complete');
for(const module of foundationModules){
  assert.ok(curriculumHub.includes('href="'+module.link+'"'),
    'The module explorer must still link to its first published lesson: '+module.id);
  built(module.link);
}


assert.ok(!p3Panel.includes('fetch(') && !p3Panel.includes('sendBeacon('),
  'P3 panels must not collect learner information');

// P4: Guidance navigation belongs only on the four free learner-planning
// pages, with exactly three real links and no change to hosted lab access.
const nextSteps=read('src/components/FoundationGuidedNextSteps.astro');
assert.ok(nextSteps.includes('@media(max-width:48rem)'),
  'Guided next-step cards must stack on mobile devices');
assert.ok(!['fetch(', 'sendBeacon(', 'XMLHttpRequest('].some(call=>nextSteps.includes(call)),
  'Guided links must not collect or submit learner information');
for(const [route,file,variant] of [
  ['/start-here/','src/content/docs/start-here.mdx','start'],
  ['/paths/students/','src/content/docs/paths/students.mdx','student'],
  ['/paths/professionals/','src/content/docs/paths/professionals.mdx','professional'],
  ['/study-plan/','src/content/docs/study-plan/index.mdx','plan'],
]){
  const html=built(route);
  assert.ok(read(file).includes('<FoundationGuidedNextSteps variant="'+variant+'" />'),
    'Missing learner-guidance component in '+file);
  assert.ok(html.includes('ghc-guided-next'),
    'Missing learner-guidance navigation on '+route);
  const links=[...html.matchAll(/<a\b[^>]*class="([^"]*)"/g)]
    .filter(([,classList])=>classList.split(/\s+/).includes('ghc-guided-next-link'));
  assert.equal(links.length,3,
    'Expected exactly three learner-guidance cards on '+route);
  assert.equal(h1(html),1,'Do not add a second title on '+route);
}
assert.ok(!built('/').includes('ghc-guided-next') &&
  !built('/about-gohackerscloud/catalog/').includes('ghc-guided-next'),
  'Guidance navigation must not spread to promotional or home pages');
assert.ok(css.includes('--sl-content-width: 78rem'),
  'P4 navigation must preserve the Academy-aligned Foundation landing width');

const challenge=built('/7-day-challenge/');
assert.ok(challenge.includes('ghc-challenge-rail')&&
  challenge.includes('data-save-progress')&&challenge.includes('data-clear-progress'),
  'Previous challenge sidebar and privacy settings must remain intact');


// P2.3: retain all published study activities and their real destinations.
const countExact=(markup,name)=>[...markup.matchAll(/class="([^"]*)"/g)].filter(([,value])=>value.split(/\s+/).includes(name)).length;
assert.deepEqual(foundationStudyWeeks.map(week=>week.week),Array.from({length:12},(_,i)=>i+1),'Keep 12 ordered study weeks');
assert.deepEqual(foundationStudyWeeks.flatMap(week=>week.modules),foundationModules.map(module=>module.id),'Study weeks cover every module in order');
assert.deepEqual(foundationCoreJourney.map(item=>item.id),['00','01','02','03','04','05','06'],'Keep all seven Core IT guides');
const planCards=built('/study-plan/');
const coreCards=built('/core-it-devops/');
assert.equal(countExact(planCards,'ghc-study-card'),12);
assert.equal(countExact(coreCards,'ghc-study-card'),7);
for(const week of foundationStudyWeeks){
 assert.ok(week.title&&week.evidence,'Study week must retain focus and practice');
 for(const id of week.modules){
   const module=foundationModules.find(item=>item.id===id);
   assert.ok(planCards.includes('href="'+module.link+'"'),'Missing weekly lesson link '+id);
   built(module.link);
 }
}
for(const item of foundationCoreJourney){
 assert.ok(item.reason&&item.evidence,'Core guide retains rationale and evidence');
 assert.ok(coreCards.includes('href="'+item.href+'"'),'Missing Core guide '+item.id);
 built(item.href);
}
for(const [route,,stage,expected] of newStageRoutes){
 const markup=built(route);
 assert.equal(countExact(markup,'ghc-stage-outcome'),expected,'Each stage card retains a learning outcome: '+route);
 assert.equal(countExact(markup,'ghc-stage-facts'),1,'One stage resource summary');
}
for(const route of ['/start-here/','/paths/students/','/paths/professionals/','/study-plan/']){
 assert.equal(countExact(built(route),'ghc-guided-step'),3,'Three enhanced guidance cards: '+route);
}
for(const route of ['/learning-hub/career-paths/','/learning-hub/certification-paths/','/learning-hub/interview-paths/']){
 const markup=built(route);
 assert.equal(countExact(markup,'ghc-role-number'),9,'Nine role cards: '+route);
 assert.equal(countExact(markup,'ghc-role-primary'),9,'One primary link per role: '+route);
 assert.equal(countExact(markup,'ghc-route-card'),9);
 assert.ok(markup.includes('data-has-sidebar'),'Retain directory sidebar: '+route);
}

console.log('Academy-style Foundation layout QA passed: one splash homepage and 16 sidebar-marked original Explore pages with four additional stage guides, '+ 
 '3 lesson + 4 pathway + 3 portfolio cards, 5 learning-stage + 6 site cards, '+ 
 'Mermaid and existing free lesson/challenge navigation.');

// Run component-local journey checks within the existing CI gate.
await import('./verify-foundation-v2-journeys.mjs');
