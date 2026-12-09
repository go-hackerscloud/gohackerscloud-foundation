import {ghcExploreRoutes} from '../src/data/ghc-explore-navigation.mjs';
import {existsSync,readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {join} from 'node:path';

// Non-blocking audit-only report. Built HTML is the source; manual
// browser checks are separate. No pages, CSS or routes are modified.
const base='https://foundation.gohackerscloud.com';
const routes=[...new Set(ghcExploreRoutes)];
const issues=[];
const counts={routes:routes.length,internalLinks:0,externalLinks:0,images:0};
const reportIssue=(severity,route,rule,detail)=>issues.push({severity,route,rule,detail});
const htmlPath=route=>join('dist',route.replace(/^\/+/,''),'index.html');
const readRoute=route=>readFileSync(htmlPath(route),'utf8');
// Match complete attribute names and preserve present-but-empty attributes,
// including HTML's valid unquoted/bare empty alt attribute.
const attr=(tag,key)=>{
 const attributes=tag.replace(/^<[^\s>]+/,'').matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/g);
 for(const match of attributes)if(match[1].toLowerCase()===key.toLowerCase())return match[2]??match[3]??match[4]??'';
 return undefined;
};
if(attr('<img src="/logo.svg" alt>','alt')!==''||
   attr('<img alt="" src="/logo.svg">','alt')!==''||
   attr('<img src=/logo.svg alt=Foundation>','alt')!=='Foundation'||
   attr('<img data-alt="logo">','alt')!==undefined||
   attr('<img title="alt=logo">','alt')!==undefined)throw new Error('Audit attribute parser regression');
if(routes.length!==16)reportIssue('review','/','sidebar-routes','Expected 16 Explore routes; found '+routes.length);
for(const route of routes){
  if(!existsSync(htmlPath(route))){reportIssue('high',route,'missing-page','No built index.html');continue;}
  const html=readRoute(route);
  const h1=[...html.matchAll(/<h1(?:\s|>)/g)].length;
  if(h1!==1)reportIssue('high',route,'h1','Expected one H1; found '+h1);
  if(!/<title[^>]*>[^<]+<\/title>/i.test(html))reportIssue('high',route,'title','Missing title');
  if(!/<meta[^>]+name=["']description["']/i.test(html))reportIssue('review',route,'description','Check meta description (possibly reversed attribute order)');
  const seen=new Set();
  for(const match of html.matchAll(/<a\b[^>]*>/gi)){
    const href=attr(match[0],'href');
    if(!href){reportIssue('review',route,'anchor','Anchor without href');continue;}
    if(/^(mailto:|tel:|javascript:|data:)/i.test(href))continue;
    let url;
    try{url=new URL(href,base+route);}catch{continue;}
    if(!['https:','http:'].includes(url.protocol))continue;
    if(url.origin!==base){counts.externalLinks++;continue;}
    counts.internalLinks++;
    const pathname=decodeURIComponent(url.pathname);
    const key=pathname+url.hash;
    if(seen.has(key))continue;seen.add(key);
    const htmlTarget=htmlPath(pathname.endsWith('/')?pathname:pathname+'/');
    const assetTarget=join('dist',pathname.replace(/^\/+/,''));
    if(!existsSync(htmlTarget)&&!existsSync(assetTarget)){reportIssue('high',route,'broken-internal-link',href);continue;}
    if(url.hash&&existsSync(htmlTarget)){
      const target=readRoute(pathname.endsWith('/')?pathname:pathname+'/');
      const fragment=decodeURIComponent(url.hash.slice(1));
      const ids=[...target.matchAll(/\bid=["']([^"']+)["']/g)].map(x=>x[1]);
      if(!ids.includes(fragment))reportIssue('review',route,'fragment-not-in-static-html',href);
    }
  }
  for(const match of html.matchAll(/<img\b[^>]*>/gi)){
    counts.images++;
    if(attr(match[0],'alt')===undefined)reportIssue('review',route,'image-alt',attr(match[0],'src')||'image');
  }
}
// Static size evidence only. Gzip estimates exclude HTTP headers, caching,
// lazy-loaded chunks and runtime work; they are not browser performance scores.
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
 const path=join(dir,entry.name);
 return entry.isDirectory()?walk(path):entry.isFile()?[path]:[];
});
const files=walk('dist').filter(path=>/\.(html|css|m?js)$/i.test(path));
const sizeOf=path=>({rawBytes:statSync(path).size,gzipBytes:gzipSync(readFileSync(path)).length});
const sizeGroups={html:{files:0,rawBytes:0,gzipBytes:0},css:{files:0,rawBytes:0,gzipBytes:0},js:{files:0,rawBytes:0,gzipBytes:0}};
for(const path of files){
 const kind=path.endsWith('.html')?'html':path.endsWith('.css')?'css':'js';
 const size=sizeOf(path),group=sizeGroups[kind];
 group.files++;group.rawBytes+=size.rawBytes;group.gzipBytes+=size.gzipBytes;
}
const pageSizes=routes.filter(route=>existsSync(htmlPath(route))).map(route=>{
 const markup=readRoute(route);
 const assets=new Set();
 for(const match of markup.matchAll(/<(?:script|link)\b[^>]*>/gi)){
   const tag=match[0];
   const script=/^<script\b/i.test(tag);
   if(!script&&!(attr(tag,'rel')||'').split(/\s+/).some(rel=>['stylesheet','modulepreload'].includes(rel.toLowerCase())))continue;
   const href=attr(tag,script?'src':'href');
   if(!href)continue;
   try{
     const url=new URL(href,base+route);
     if(url.origin!==base)continue;
     const path=join('dist',decodeURIComponent(url.pathname).replace(/^\/+/,''));
     if(/\.(css|m?js)$/i.test(path)&&existsSync(path)&&statSync(path).isFile())assets.add(path);
   }catch{}
 }
 const directAssets=[...assets].map(sizeOf);
 return {route,html:sizeOf(htmlPath(route)),directScriptAndStyleAssets:assets.size,directAssetRawBytes:directAssets.reduce((sum,item)=>sum+item.rawBytes,0),directAssetGzipBytes:directAssets.reduce((sum,item)=>sum+item.gzipBytes,0)};
});
const staticSizes={totals:sizeGroups,priorityPages:pageSizes,limitations:'Generated file sizes and Node gzip estimates only; excludes transitive asset loading, images, HTTP overhead, CDN compression/cache, runtime and network timing.'};

const result={
  staticSizes,
  name:'Foundation P5 audit-first static scan',
  scope:'16 public Explore routes from canonical navigation metadata, built HTML only',
  counts,
  findings:issues,
  limitations:[
    'Not a full accessibility or WCAG audit',
    'No browser layout, mobile zoom, keyboard or screen-reader testing',
    'No Lighthouse, Core Web Vitals or remote external-link verification',
    'Fragments inserted after hydration may be reported for manual review'
  ]
};
const dest='dist/foundation-p5-audit.json';
writeFileSync(dest,JSON.stringify(result,null,2)+'\n');
console.log('P5.3 static size baseline: '+JSON.stringify(sizeGroups));
for(const page of pageSizes.filter(item=>['/','/curriculum/','/7-day-challenge/'].includes(item.route)))console.log('P5.3 page size: '+JSON.stringify(page));
console.log('P5 static audit: '+routes.length+' routes, '+counts.internalLinks+' internal links, '+issues.length+' findings. Report: '+dest);
for(const issue of issues.slice(0,30))console.log('AUDIT ['+issue.severity+'] '+issue.route+' '+issue.rule+' '+issue.detail);
if(issues.length>30)console.log('Additional findings in '+dest);
// Observational only. Separate fix PRs will address confirmed findings.
