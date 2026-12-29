// Live provider response replay via curl for this environment; no invented prices.
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname} from 'node:path';
const run=promisify(execFile);const out=process.env.TEST_OUTPUT||'/tmp/v020-browser';await mkdir(out,{recursive:true});
const promoFixture=JSON.parse(await readFile('tests/fixtures/market-promos-2026-12-28.json','utf8'));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.avif':'image/avif','.wasm':'application/wasm','.gz':'application/gzip'};
const server=createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/tiopoketcg\//,'');if(!path)path='index.html';let file=resolve('dist',path);if(!file.startsWith(resolve('dist')+'/'))throw Error();let body=await readFile(file);if(/^data\/tcgplayer\/\d+\.json$/.test(path)){const d=JSON.parse(body);for(const x of promoFixture.cards)if(path==='data/tcgplayer/'+(x.record.id%32)+'.json')d.rows[x.record.id]=x.record;body=Buffer.from(JSON.stringify(d))}res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(body)}catch{res.writeHead(404);res.end('not found')}});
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
 await overflow();
 for(const x of promoFixture.cards){
  await page.locator('.recent-section .result-card').filter({hasText:x.name}).click();
  await page.locator('.general-reference-row').waitFor({timeout:45000});
  const row=page.locator('.general-reference-row');
  assert.equal(await row.count(),1);
  assert.ok((await row.innerText()).includes('TCGplayer · vía TCGCSV'));
  assert.ok((await row.innerText()).includes('Sin desglose por idioma'));
  assert.ok(await row.locator('a[href="https://www.tcgplayer.com/product/'+x.record.id+'"]').count());
  assert.equal(await row.locator('button').count(),1);await overflow();
  console.log(x.name, (await row.innerText()).replace(/\n/g,' | '));
  await row.getByRole('button',{name:/Agregar al carrito · Mercado general/}).click();
  await page.locator('.cart-item').filter({hasText:x.name}).waitFor();
  assert.ok((await page.locator('.cart-item').filter({hasText:x.name}).innerText()).includes('Mercado general'));
  assert.ok((await page.locator('.cart-item').filter({hasText:x.name}).innerText()).includes('Sin desglose por idioma'));
  await page.getByRole('button',{name:'Inicio',exact:true}).click();
 }
 await page.locator('#query').fill('MEP EN 090');await page.getByRole('button',{name:'Buscar',exact:true}).first().click();
 await page.locator('.result-card').filter({hasText:'Mega Darkrai ex'}).first().click();
 await page.getByRole('button',{name:'Volver al inicio'}).click();
 await page.locator('.recent-section .result-card').first().waitFor();assert.equal(await page.locator('#query').inputValue(),'');assert.equal(await page.locator('.recent-section .result-card').count(),5);
 await page.reload();await page.getByRole('button',{name:'Carrito',exact:false}).last().click();await page.locator('.cart-item').first().waitFor();assert.equal(await page.locator('.cart-item').count(),3);
 const dl=page.waitForEvent('download');await page.getByRole('button',{name:'Exportar CSV'}).click();const downloaded=await dl;const csvText=await readFile(await downloaded.path(),'utf8');assert.ok(csvText.includes('Sin desglose por idioma'));assert.ok(csvText.includes('Mega Darkrai ex'));
 console.log('PASS cart persistent, CSV and fresh home with cleared search');
 console.log('PASS: 3 promotional cards, exact product references and general market, no fabricated language');
}finally{await browser.close();server.close()}
