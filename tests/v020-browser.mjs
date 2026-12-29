// Live provider response replay via curl for this environment; no invented prices.
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname} from 'node:path';
const run=promisify(execFile);const out=process.env.TEST_OUTPUT||'/tmp/v020-browser';await mkdir(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.avif':'image/avif','.wasm':'application/wasm','.gz':'application/gzip'};
const server=createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/tiopoketcg\//,'');if(!path)path='index.html';let file=resolve('dist',path);if(!file.startsWith(resolve('dist')+'/'))throw Error();const body=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(body)}catch{res.writeHead(404);res.end('not found')}});
await new Promise(r=>server.listen(Number(process.env.TEST_PORT||4193),'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,acceptDownloads:true,serviceWorkers:'block'});
 const cache=new Map();const providers=/^https:\/\/(?:pokemon\.cardcorpus\.com|prices\.cardcorpus\.com|img\.cardcorpus\.com|api\.frankfurter\.dev|tcgplayer-cdn\.tcgplayer\.com|api\.tcgdex\.net)\//;
 await context.route('https://**/*',async route=>{
  const url=route.request().url();if(!providers.test(url))return route.abort();
  if(!cache.has(url))cache.set(url,(async()=>{
   const {stdout}=await run('curl',['-sSL','--max-time','16','-w','\n%{http_code}',url],{encoding:'buffer',maxBuffer:30*1024*1024});
   const status=Number(stdout.subarray(-3).toString()),body=stdout.subarray(0,-4);
   if(![200,404].includes(status))console.log('provider',status,url);
   return {status,body,headers:{'Access-Control-Allow-Origin':'*','Content-Type':types[extname(new URL(url).pathname)]||'application/json'}};
  })().catch(()=>({status:503,body:'Unavailable',headers:{'Access-Control-Allow-Origin':'*'}})));
  try{await route.fulfill(await cache.get(url))}catch{}
 });
 const page=await context.newPage();page.on('pageerror',e=>console.log('pageerror',e.message));
 await page.goto('http://127.0.0.1:'+(process.env.TEST_PORT||4193)+'/tiopoketcg/');await page.locator('.recent-section .result-card').first().waitFor({timeout:30000});
 assert.equal(await page.locator('.recent-section .result-card').count(),5);
 const overflow=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('main,.price-table-wrap')].every(x=>x.scrollWidth<=x.clientWidth+1)),true);
 await overflow();await page.locator('.recent-section .result-card img').first().waitFor({timeout:25000});await page.screenshot({path:out+'/home.png'});
 const home=[];
 for(let i=0;i<(process.env.SKIP_HOME_TEST?0:5);i++){
  await page.locator('.recent-section .result-card').nth(i).click();
  await page.locator('.price-table').waitFor({timeout:45000});
  await page.waitForFunction(()=>!document.querySelector('.price-table')?.innerText.includes('Consultando…'),{timeout:45000});
  const name=await page.locator('.detail-heading h1').innerText(),table=await page.locator('.price-table').innerText();
  const img=page.getByRole('button',{name:/Ver carta completa:/});await img.waitFor({timeout:25000});
  await img.click();await page.locator('dialog[open] .lightbox-image').waitFor();await overflow();
  assert.equal(await page.locator('dialog[open] .lightbox-image').evaluate(el=>{const r=el.getBoundingClientRect();return r.width<=innerWidth&&r.height<=innerHeight}),true);
  await page.getByRole('button',{name:'Cerrar vista completa'}).click();await page.locator('dialog[open]').waitFor({state:'hidden'});await overflow();
  home.push({name,table});console.log('HOME',name,table.replace(/\n/g,' | '));
  await page.getByRole('button',{name:'Inicio',exact:true}).click();
 }
 await page.locator('#query').fill('SV2A JP 025/165');await page.getByRole('button',{name:'Buscar',exact:true}).first().click();await page.locator('.result-card').first().waitFor({timeout:30000});
 await page.locator('.result-card').first().click();await page.locator('.copy-confirm').waitFor({timeout:45000});await page.getByRole('button',{name:'Confirmar impresión Patrón Poké Ball',exact:true}).first().click();
 await page.waitForFunction(()=>document.querySelector('.price-table')?.innerText.includes('TCGplayer')&&!document.querySelector('.price-table')?.innerText.includes('Consultando…'),{timeout:45000});
 await overflow();await page.screenshot({path:out+'/detail.png'});
 const table=await page.locator('.price-table').innerText();const captured=await cache.get('https://pokemon.cardcorpus.com/v1/marketplaces/japanese/pokemon-card-151.json');const sku=JSON.parse(captured.body).cards['025'].variants['poke-ball'].tcgplayer.product;assert.ok(await page.locator('a.quote-link[href="https://www.tcgplayer.com/product/'+sku+'"]').count());assert.ok(await page.getByText('Impresión identificada: Patrón Poké Ball',{exact:true}).count());console.log('JP',table.replace(/\n/g,' | '));assert.ok(await page.locator('a.quote-link[href*="tcgplayer.com/product/"]').count());
 const add=page.getByRole('button',{name:/Agregar al carrito · Japonés/});await add.click();await page.locator('.cart-item').waitFor();await overflow();
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Exportar CSV'}).click();const dl=await download;assert.equal(dl.suggestedFilename(),'tiopoketcg-carrito.csv');
 await page.reload();await page.getByRole('button',{name:'Carrito',exact:false}).last().click();await page.locator('.cart-item').waitFor();await page.screenshot({path:out+'/cart.png'});
 assert.ok(await page.evaluate(()=>{const e=new Event('gesturestart',{cancelable:true});document.dispatchEvent(e);return e.defaultPrevented}));
 await writeFile(out+'/results.json',JSON.stringify({home,japanese:table,cart:true,mobile:true},null,2));
 console.log('PASS 390×844, catálogo, precio japonés, carrito persistente y CSV');
 await page.getByRole('button',{name:'Inicio',exact:true}).click();
 await page.locator('#query').fill('CEL EN 005/025');await page.getByRole('button',{name:'Buscar',exact:true}).first().click();await page.locator('.result-card').first().waitFor({timeout:30000});await page.locator('.result-card').first().click();
 await page.locator('.price-table').waitFor({timeout:45000});await page.waitForFunction(()=>!document.querySelector('.price-table')?.innerText.includes('Consultando…'),{},{timeout:45000});
 const celebrations=await page.locator('.price-table').innerText();console.log('CEL',celebrations.replace(/\n/g,' | '));assert.ok(celebrations.includes('TCGmatch')||celebrations.includes('TCGplayer'));await overflow();
 await page.locator('.price-panel').scrollIntoViewIfNeeded();await page.screenshot({path:out+'/celebrations.png'});
 await writeFile(out+'/results.json',JSON.stringify({home,japanese:table,celebrations,cart:true,mobile:true},null,2));
}finally{await browser.close();server.close()}
