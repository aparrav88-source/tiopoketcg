import {readdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const files=['./','./index.html','./manifest.webmanifest',...readdirSync('dist/assets').map(x=>'./assets/'+x),...readdirSync('dist/images').map(x=>'./images/'+x)];
const version=createHash('sha256').update(files.join('|')).digest('hex').slice(0,12);
writeFileSync('dist/sw.js',`const CACHE='tiopoketcg-${version}';const FILES=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('tiopoketcg-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;if((u.pathname.includes('/data/jp/')||u.pathname.includes('/data/jp-catalog/')||u.pathname.includes('/data/match/')||u.pathname.includes('/data/tcgplayer/')||u.pathname.endsWith('/data/recent.json'))){e.respondWith(fetch(e.request).then(r=>{if(!r.ok)throw Error('Price snapshot unavailable');const copy=r.clone();return caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{}).then(()=>r)}).catch(()=>caches.match(e.request).then(hit=>hit||Response.error())));return}if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('./index.html')));return}e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return r})))});
`);
