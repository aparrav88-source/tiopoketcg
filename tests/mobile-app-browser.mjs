import {chromium} from 'playwright';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const feed=read('../public/data/recent.json');
const cards={...read('../src/snapshots.json'),...read('../public/data/recent-details.json').cards};
const imageDir=process.env.CARD_IMAGE_FIXTURES;
const captures=imageDir&&existsSync(path.join(imageDir,'images.json'))?JSON.parse(readFileSync(path.join(imageDir,'images.json'),'utf8')):[];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,serviceWorkers:'allow'});
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://api.tcgdex.net/v2/**',async r=>{
  const [,lang,type,key]=new URL(r.request().url()).pathname.split('/').slice(1);
  const list=Object.entries(cards).filter(([k])=>k.startsWith(lang+':')).map(([,c])=>c);
  const sets=[...new Map(list.map(c=>[c.set.id,c.set])).values()],q=new URL(r.request().url()).searchParams;
  const data=type==='sets'?(key?{...sets.find(s=>s.id===key),cards:list.filter(c=>c.set.id===key)}:sets):key?list.find(c=>c.id===key):q.has('localId')?list.filter(c=>c.localId===q.get('localId')):q.has('name')?list.filter(c=>c.name.toLowerCase().includes(q.get('name').toLowerCase())):list;
  await r.fulfill({status:data?200:404,json:data||{},headers:{'access-control-allow-origin':'*'}});
 });
 await p.route('https://api.frankfurter.dev/**',r=>r.fulfill({status:503,body:''}));
 async function imageRoute(r){
  const url=r.request().url();
  const capture=captures.find(c=>c.url===url||c.url?.replace('/high.webp','/low.webp')===url);
  if(capture?.file)return r.fulfill({status:200,contentType:capture.type,body:readFileSync(path.join(imageDir,capture.file))});
  // A deterministic image is used only when external captures are absent.
  if(!captures.length)return r.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="840"><rect width="600" height="840" fill="teal"/></svg>'});
  return r.fulfill({status:404,body:''});
 }
 await p.route('https://assets.tcgdex.net/**',imageRoute);
 await p.route('https://tcgplayer-cdn.tcgplayer.com/**',imageRoute);
 const base=process.env.TEST_URL||'http://127.0.0.1:4192/tiopoketcg/';
 await p.goto(base);
 await p.locator('.recent-section .result-card').last().waitFor();
 assert.equal(await p.locator('.recent-section .result-card').count(),5);
 const viewport=await p.locator('meta[name=viewport]').getAttribute('content');
 for(const rule of ['width=device-width','initial-scale=1','maximum-scale=1','user-scalable=no','viewport-fit=cover'])assert.ok(viewport.includes(rule),rule);
 const manifestUrl=await p.locator('link[rel=manifest]').getAttribute('href');
 const manifest=await (await p.request.get(new URL(manifestUrl,base).href)).json();
 assert.equal(manifest.display,'standalone');assert.equal(manifest.orientation,'portrait');assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');assert.equal(manifest.id,'./');
 for(const icon of manifest.icons){
  const response=await p.request.get(new URL(icon.src,new URL(manifestUrl,base)).href);assert.ok(response.ok());
  const bytes=await response.body();const size=Number(icon.sizes.split('x')[0]);assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);
 }
 await p.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.active,{},{timeout:15000});
 const registration=await p.evaluate(async()=>({scope:(await navigator.serviceWorker.ready).scope,manifestCached:!!(await caches.match(new URL('./manifest.json',location.href)))}));
 assert.equal(registration.scope,base);assert.ok(registration.manifestCached);
 const dims=()=>p.evaluate(()=>{
  const root=document.querySelector('#root'),main=document.querySelector('main'),nav=document.querySelector('.mobile-nav'),head=document.querySelector('.topbar');
  const r=root.getBoundingClientRect(),m=main.getBoundingClientRect(),n=nav.getBoundingClientRect(),h=head.getBoundingClientRect();
  return {w:innerWidth,h:innerHeight,scale:visualViewport.scale,visualHeight:visualViewport.height,rootW:r.width,rootH:r.height,docW:document.documentElement.scrollWidth,rootScroll:root.scrollWidth,mainScroll:main.scrollWidth,mainW:main.clientWidth,mainH:main.clientHeight,mainContent:main.scrollHeight,mainTop:m.top,mainBottom:m.bottom,headTop:h.top,headBottom:h.bottom,navTop:n.top,navBottom:n.bottom,scrollY};
 });
 function near(a,b,msg){assert.ok(Math.abs(a-b)<=1.5,msg+': '+a+' != '+b)}
 async function fit(){
  const d=await dims();
  near(d.rootW,d.w,'Shell width');near(d.rootH,d.visualHeight,'Shell height');near(d.navBottom,d.rootH,'Bottom nav');
  near(d.mainTop,d.headBottom,'Header and main');near(d.mainBottom,d.navTop,'Main and nav');
  assert.ok(d.docW<=d.w&&d.rootScroll<=d.rootW+1&&d.mainScroll<=d.mainW+1,JSON.stringify(d));
  near(d.scale,1,'No zoom');assert.equal(d.scrollY,0);
  return d;
 }
 const first=await fit();assert.ok(first.mainContent>first.mainH);
 // Scroll only the content while header and nav remain stationary.
 await p.locator('main').evaluate(e=>e.scrollTo(0,e.scrollHeight));await p.waitForTimeout(120);
 const afterScroll=await fit();near(afterScroll.navBottom,first.navBottom,'Stationary navigation');near(afterScroll.headTop,first.headTop,'Stationary header');
 assert.ok(await p.locator('main').evaluate(e=>e.scrollTop)>0);
 await p.locator('main').evaluate(e=>e.scrollTo(0,0));
 await p.locator('#query').focus();assert.ok(await p.locator('#query').evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=16));await p.locator('#query').blur();
 const cdp=await context.newCDPSession(p);
 async function pinchAt(x,y){
  // Real multi-touch input through Chromium, not just a metadata assertion.
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-25,y,id:0},{x:x+25,y,id:1}]});
  for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-25-i*10,y,id:0},{x:x+25+i*10,y,id:1}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForTimeout(250);near((await dims()).scale,1,'Pinch blocked');
 }
 async function doubleTap(x,y){
  await p.touchscreen.tap(x,y);await p.touchscreen.tap(x,y);await p.waitForTimeout(350);near((await dims()).scale,1,'Double tap blocked');
 }
 await pinchAt(195,260);await doubleTap(190,200);await fit();
 const results=[];
 const home=async()=>{await p.getByRole('button',{name:'Inicio',exact:true}).last().tap();await p.locator('.recent-section .result-card').last().waitFor();await fit()};
 for(const [idx,c] of feed.cards.entries()){
  await p.locator('.recent-section .result-card').nth(idx).tap();
  await p.getByRole('heading',{name:new RegExp(c.name+' '+c.localId)}).waitFor();await fit();
  const trigger=p.getByRole('button',{name:'Ver carta completa: '+c.name,exact:true});await trigger.waitFor();
  await trigger.tap();
  const dialog=p.getByRole('dialog',{name:'Vista completa de '+c.name});await dialog.waitFor();
  const img=dialog.locator('img');await img.evaluate(e=>e.decode());await p.waitForTimeout(210);
  const info=await dialog.evaluate(e=>{const box=e.getBoundingClientRect(),image=e.querySelector('img'),b=image.getBoundingClientRect(),stage=e.querySelector('.lightbox-stage').getBoundingClientRect();return {dw:box.width,dh:box.height,x:box.x,y:box.y,r:b.width/b.height,natural:image.naturalWidth/image.naturalHeight,ix:b.x,iy:b.y,iw:b.width,ih:b.height,sx:stage.x,sy:stage.y,sw:stage.width,sh:stage.height,source:image.currentSrc,animation:getComputedStyle(e).animationDuration}})
  near(info.dw,390,'Modal width');near(info.dh,844,'Modal height');near(info.x,0,'Modal origin X');near(info.y,0,'Modal origin Y');
  assert.ok(Math.abs(info.r/info.natural-1)<.02,'Non-deformed ratio: '+JSON.stringify(info));
  assert.ok(info.ix>=0&&info.iy>=info.sy&&info.ix+info.iw<=390.5&&info.iy+info.ih<=844.5);
  near(info.ix+info.iw/2,195,'Horizontally centered image');
  assert.ok(Math.abs(info.iy+info.ih/2-(info.sy+info.sh/2))<=12,'Vertically centered image');
  assert.equal(info.source,await trigger.locator('img').getAttribute('src'));
  // Touching the picture does not close the dialog.
  await p.touchscreen.tap(info.ix+info.iw/2,info.iy+info.ih/2);assert.ok(await dialog.isVisible());
  await pinchAt(195,430);await doubleTap(195,430);assert.ok(await dialog.isVisible());
  if(idx===0&&process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'lightbox-390.png')});
  // Alternate both required closing gestures. Check transition lifecycle.
  if(idx%2===0)await dialog.getByRole('button',{name:'Cerrar vista completa'}).tap();
  else await p.touchscreen.tap(4,Math.floor(info.sy+info.sh/2));
  await dialog.waitFor({state:'hidden'});await fit();
  assert.equal(await p.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'Ver carta completa: '+c.name);
  if(idx===0){
   await p.getByRole('button',{name:'Ver carta completa',exact:true}).tap();
   await dialog.waitFor();await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  }
  results.push({name:c.name,source:info.source,dimensions:[Math.round(info.iw),Math.round(info.ih)],pinchAndDoubleTap:'blocked'});
  await home();
 }
 await p.setViewportSize({width:320,height:640});await p.waitForTimeout(150);await fit();
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(150);await fit();
 await p.getByRole('button',{name:'Carrito',exact:true}).last().tap();await p.getByRole('heading',{name:'Mi carrito'}).waitFor();await fit();
 assert.deepEqual(errors,[]);console.log(JSON.stringify({viewport:'390×844',orientation:'portrait',manifest:registration,actualImageCaptures:captures.length,results},null,2));console.log('Mobile viewport, fixed header/nav, PWA manifest/cache, pinch/double-tap, full images and both close gestures: OK');
}finally{await browser.close()}
