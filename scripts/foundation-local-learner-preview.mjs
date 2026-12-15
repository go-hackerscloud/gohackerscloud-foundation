import {createServer} from 'node:https';
import {readFileSync} from 'node:fs';
import {X509Certificate} from 'node:crypto';
import {fileURLToPath} from 'node:url';

export const previewOrigin='https://foundation.ghc.localhost:3445';
const auth='https://auth.ghc.localhost:3443/api/foundation/auth/login';
const engine='https://test.ghc.localhost:3444/student/lifecycle';
export function validatePreviewEnv(env){
 if(env.GHC_FOUNDATION_LOCAL_NAV_PREVIEW!=='1'||env.GHC_FOUNDATION_ASSESSMENTS_ENABLED!=='0'||env.GHC_ACADEMY_ASSESSMENTS_ENABLED!=='0'||!env.GHC_FOUNDATION_PREVIEW_CERT||!env.GHC_FOUNDATION_PREVIEW_KEY)throw Error('LOCAL_PREVIEW_CONFIG_DENIED');
}
export function renderPreview(){
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>My Learning · Foundation staging</title><link rel="stylesheet" href="/preview.css"></head><body><main><header><p class="eyebrow">GOHACKERSCLOUD FOUNDATION · LOCAL STAGING</p><h1>My Learning</h1><p>Controlled learner integration preview. This page does not authenticate you or grant assessment access.</p></header><section aria-label="Learning journey"><article><p class="eyebrow">01 · FOUNDATION ACCOUNT</p><h2>Sign in / manage account</h2><p>Use the restricted local Auth service. Enter your code only on that service. Sign out there to invalidate the linked Engine authorization.</p><a href="${auth}">Open secure Foundation account</a></article><article><p class="eyebrow">02 · VERIFIED LEARNING</p><h2>Assessment dashboard</h2><p>Open the Engine dashboard, then explicitly select its sign-in control. The Engine verifies your separate approved entitlement. History and results appear only after server authorization.</p><a href="${engine}">Open local Test Engine dashboard</a></article><article><p class="eyebrow">03 · FREE LEARNING</p><h2>Continue your studies</h2><p>All 16 modules remain publicly readable. Local checklist choices are not verified assessment results.</p><a href="https://foundation.gohackerscloud.com/curriculum/">Browse public Foundation curriculum</a></article></section><footer>Local staging only · Production assessments disabled · No credential or progress collection on this page</footer></main></body></html>`;
}
const css=':root{color-scheme:light dark;font-family:system-ui,sans-serif}body{margin:0;background:#101827;color:#e2e8f0}main{max-width:68rem;margin:auto;padding:clamp(1rem,4vw,3rem)}h1{font-size:clamp(2rem,5vw,3rem);margin:.3rem 0}h2{font-size:1.25rem}p{line-height:1.6}.eyebrow{font-size:.78rem;font-weight:750;color:#93c5fd;letter-spacing:.05em}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:1rem;margin:2rem 0}article{background:#1e293b;border:1px solid #475569;border-radius:12px;padding:1rem;display:flex;flex-direction:column}article p:not(.eyebrow){flex:1}a{display:inline-flex;align-items:center;min-height:44px;color:#bfdbfe;font-weight:700}a:focus-visible{outline:3px solid #93c5fd;outline-offset:4px}footer{color:#cbd5e1;font-size:.85rem}';
export function createPreviewHandler(){
 return (q,r)=>{
  r.setHeader('Cache-Control','no-store');r.setHeader('Referrer-Policy','no-referrer');r.setHeader('X-Robots-Tag','noindex, nofollow');r.setHeader('X-Content-Type-Options','nosniff');r.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  if(q.headers.host!=='foundation.ghc.localhost:3445'||q.socket.remoteAddress!=='127.0.0.1'||['forwarded','x-forwarded-for','x-forwarded-host'].some(n=>q.headers[n]!==undefined)){r.writeHead(403);return r.end('Denied');}
  if(q.method!=='GET'){r.writeHead(405);return r.end('Method denied');}
  if(q.url==='/my-learning/'){r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return r.end(renderPreview());}
  if(q.url==='/preview.css'){r.writeHead(200,{'Content-Type':'text/css; charset=utf-8'});return r.end(css);}
  r.writeHead(404);return r.end('Not found');
 };
}
export async function startPreview(env=process.env){
 validatePreviewEnv(env);
 const cert=readFileSync(env.GHC_FOUNDATION_PREVIEW_CERT),key=readFileSync(env.GHC_FOUNDATION_PREVIEW_KEY);
 const x=new X509Certificate(cert);
 if(!x.checkHost('foundation.ghc.localhost',{subject:'never',wildcards:false})||Date.now()<Date.parse(x.validFrom)||Date.now()>=Date.parse(x.validTo))throw Error('LOCAL_PREVIEW_CERT_DENIED');
 const server=createServer({cert,key,minVersion:'TLSv1.2'},createPreviewHandler());
 server.requestTimeout=10000;server.headersTimeout=5000;server.maxConnections=8;
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(3445,'127.0.0.1',resolve);});
 return server;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{const server=await startPreview();console.log('Local Foundation preview: '+previewOrigin+'/my-learning/');const close=()=>{server.closeAllConnections();server.close();};process.once('SIGINT',close);process.once('SIGTERM',close);}catch{console.error('FAIL: local Foundation preview startup denied');process.exitCode=1;}
}
