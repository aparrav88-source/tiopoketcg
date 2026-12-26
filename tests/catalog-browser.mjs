import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const cards=read('../src/snapshots.json');
for(const name of ['snorlax','me06-001','sv08.5-001','sv05-001']){const c=read('fixtures/v019/'+name+'.json');cards['en:'+c.id]=c}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://api.tcgdex.net/v2/**',async r=>{
  const [,lang,type,key]=new URL(r.request().url()).pathname.split('/').slice(1);
  const list=Object.entries(cards).filter(([k])=>k.startsWith(lang+':')).map(([,c])=>c);
  const sets=[...new Map(list.map(c=>[c.set.id,c.set])).values()];
  const q=new URL(r.request().url()).searchParams;
  const data=type==='sets'?(key?{...sets.find(s=>s.id===key),cards:list.filter(c=>c.set.id===key)}:sets):key?list.find(c=>c.id===key):q.has('localId')?list.filter(c=>c.localId===q.get('localId')):q.has('name')?list.filter(c=>c.name.toLowerCase().includes(q.get('name').toLowerCase())):list;
  await r.fulfill({status:data?200:404,json:data||{},headers:{'access-control-allow-origin':'*'}});
 });
 await p.route('https://api.frankfurter.dev/**',r=>r.fulfill({status:503,body:''}));
 await p.route('https://assets.tcgdex.net/**',r=>r.fulfill({status:404,body:''}));
 await p.route('https://tcgplayer-cdn.tcgplayer.com/**',r=>r.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="280"><rect width="200" height="280" fill="teal"/></svg>'}));
 await p.goto(process.env.TEST_URL||'http://127.0.0.1:4180/');
 await p.getByRole('heading',{name:'Novedades'}).waitFor();
 const latest=p.locator('.recent-section .result-card');await latest.last().waitFor();assert.equal(await latest.count(),5);
 assert.equal(await p.locator('.recent-section').getByText(/Lanzamiento/).count(),5);
 await latest.first().click();await p.getByRole('heading',{name:/Heracross/}).waitFor();await p.getByRole('button',{name:'Normal',exact:true}).click();
 await p.getByText('Referencia general · TCGplayer',{exact:true}).waitFor();
 await p.getByRole('button',{name:'Inicio',exact:true}).last().click();
 await p.locator('#query').fill('76/131');await p.getByRole('button',{name:'Buscar',exact:true}).first().click();
 await p.getByRole('button',{name:/Snorlax ex.*Prismatic Evolutions.*076\/131/}).click();
 await p.getByRole('heading',{name:/Snorlax ex.*076\/131/}).waitFor();
 await p.getByRole('button',{name:'Holofoil',exact:true}).click();
 const gp=p.locator('.general-price');await gp.waitFor();
 assert.match(await gp.innerText(),/TCGplayer/);
 assert.match(await gp.locator('.market-value').innerText(),/1\.177/);
 assert.equal(await gp.getByRole('link',{name:'Ver fuente'}).getAttribute('href'),'https://www.tcgplayer.com/product/610431');
 assert.equal(await p.getByRole('table').getByText('—',{exact:true}).count(),9);
 assert.equal(await p.getByRole('button',{name:/Agregar al carrito/}).count(),0);
 for(const label of ['Holofoil · Sello de edición','Holofoil · Jumbo']){
  await p.getByRole('button',{name:label,exact:true}).click();assert.equal(await gp.count(),0);
 }
 await p.getByRole('button',{name:'Holofoil',exact:true}).click();
 for(const width of [320,390]){await p.setViewportSize({width,height:844});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)}
 assert.deepEqual(errors,[]);console.log('Latest 5, two unrelated cards, printed collector search, catalog-backed CLP, exact source and variants, mobile 320/390: OK');
}finally{await browser.close()}
