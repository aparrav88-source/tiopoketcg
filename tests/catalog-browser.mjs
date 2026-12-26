import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const feed=read('../public/data/recent.json');
const cards={...read('../src/snapshots.json'),...read('../public/data/recent-details.json').cards};
for(const name of ['snorlax','sv08.5-001','sv05-001']){const c=read('fixtures/v019/'+name+'.json');cards['en:'+c.id]=c}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));let missingSku=false,detailDown=false;
 await p.route('https://api.tcgdex.net/v2/**',async r=>{
  const [,lang,type,key]=new URL(r.request().url()).pathname.split('/').slice(1);
  const list=Object.entries(cards).filter(([k])=>k.startsWith(lang+':')).map(([,c])=>c);
  const sets=[...new Map(list.map(c=>[c.set.id,c.set])).values()];
  const q=new URL(r.request().url()).searchParams;
  let data=type==='sets'?(key?{...sets.find(s=>s.id===key),cards:list.filter(c=>c.set.id===key)}:sets):key?list.find(c=>c.id===key):q.has('localId')?list.filter(c=>c.localId===q.get('localId')):q.has('name')?list.filter(c=>c.name.toLowerCase().includes(q.get('name').toLowerCase())):list;
  if(missingSku&&key&&type==='cards'&&data&&feed.cards.some(c=>c.id===key))data={...data,pricing:undefined,variants_detailed:[]};
  if(detailDown&&key&&type==='cards'&&feed.cards.some(c=>c.id===key))return r.fulfill({status:503,body:''});
  await r.fulfill({status:data?200:404,json:data||{},headers:{'access-control-allow-origin':'*'}});
 });
 await p.route('https://api.frankfurter.dev/**',r=>r.fulfill({status:503,body:''}));
 await p.route('https://assets.tcgdex.net/**',r=>r.fulfill({status:404,body:''}));
 await p.route('https://tcgplayer-cdn.tcgplayer.com/**',r=>r.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="280"><rect width="200" height="280" fill="teal"/></svg>'}));
 await p.goto(process.env.TEST_URL||'http://127.0.0.1:4180/');
 const goHome=async()=>{await p.getByRole('button',{name:'Inicio',exact:true}).last().click();await p.locator('.recent-section .result-card').last().waitFor()};
 const latest=p.locator('.recent-section .result-card');await latest.last().waitFor();
 assert.equal(await p.locator('.result-card').count(),5);assert.equal(await p.getByText('Cartas de prueba',{exact:true}).count(),0);assert.equal(await p.locator('.hero-card').count(),0);
 const rows=[];
 for(const fallback of [false,true]){
  missingSku=fallback;
  for(const [idx,c] of feed.cards.entries()){
   await latest.nth(idx).click();await p.getByRole('heading',{name:new RegExp(c.name+' '+c.localId)}).waitFor();
   if(await p.getByRole('button',{name:'Normal',exact:true}).count())await p.getByRole('button',{name:'Normal',exact:true}).click();
   else if(await p.getByRole('button',{name:'Holofoil',exact:true}).count())await p.getByRole('button',{name:'Holofoil',exact:true}).click();
   const g=p.locator('table .general-reference-row');await g.waitFor();
   const value=(await g.locator('.market-value').innerText()).split('\n')[0].trim();
   const url=await g.getByRole('link',{name:'Ver fuente'}).getAttribute('href');
   assert.match(value,/^\$[\d.]+$/);assert.match(url,/^https:\/\/www.tcgplayer.com\/product\/\d+$/);
   assert.match(await g.innerText(),/TCGplayer/);assert.match(await g.innerText(),/Sin desglose por idioma/);
   assert.equal(await p.locator('.general-price').count(),0);
   const item={id:c.id,name:c.name,value,url};rows.push({fallback,...item});
   for(const width of [320,390]){await p.setViewportSize({width,height:844});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)}
   if(idx===0&&!fallback)await p.screenshot({path:'../checks/v020/table-mobile.png',fullPage:true});
   await goHome();
  }
 }
 assert.deepEqual(rows.slice(0,5).map(({fallback,...x})=>x),rows.slice(5).map(({fallback,...x})=>x));
 detailDown=true;missingSku=false;await latest.first().click();await p.getByRole('button',{name:'Normal',exact:true}).click();await p.locator('table .general-reference-row').waitFor();detailDown=false;
 const search=async(q,label)=>{await goHome();await p.locator('#query').fill(q);await p.getByRole('button',{name:'Buscar',exact:true}).first().click();await p.getByRole('button',{name:label}).click();await p.getByRole('heading',{name:'Precio de mercado'}).waitFor()};
 await search('76/131',/Snorlax ex.*Prismatic Evolutions.*076\/131/);
 await p.getByRole('button',{name:'Holofoil',exact:true}).click();
 assert.match(await p.locator('table .general-reference-row .market-value').innerText(),/1\.177/);
 await p.getByRole('button',{name:'Holofoil · Jumbo',exact:true}).click();
 await p.getByText('Sin precio disponible para esta variante en las fuentes consultadas.',{exact:true}).waitFor();
 assert.equal(await p.locator('table .general-reference-row').count(),0);
 await search('082/167',/Alakazam.*Twilight Masquerade.*082\/167/);
 await p.getByRole('button',{name:'Holofoil',exact:true}).click();
 const table=p.getByRole('table');await table.getByText('$325',{exact:true}).waitFor();await table.getByText('$400',{exact:true}).waitFor();await table.getByText('$508',{exact:true}).waitFor();assert.equal(await table.getByRole('button',{name:/Agregar al carrito/}).count(),4);
 assert.deepEqual(errors,[]);console.log(JSON.stringify(rows,null,2));console.log('Five cards, 10 exact source/price checks, home, offline details, no-price state, prior language table, mobile widths: OK');
}finally{await browser.close()}
