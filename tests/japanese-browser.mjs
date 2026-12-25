import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
const snapshots=JSON.parse(readFileSync(new URL('../src/snapshots.json',import.meta.url),'utf8'));
const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:390,height:844}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.route('https://api.frankfurter.dev/v2/rate/**',async route=>{
 const c=route.request().url().split('/').at(-2);
 await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({date:'2026-12-25',base:c,quote:'CLP',rate:({USD:1015.06,EUR:1085.13,JPY:6.2679})[c]})});
});
await p.route('https://api.tcgdex.net/v2/**',async route=>{
 const [,lang,type,key]=new URL(route.request().url()).pathname.split('/').slice(1);
 const cards=Object.entries(snapshots).filter(([id])=>id.startsWith(lang+':')).map(([,c])=>c);
 const sets=[...new Map(cards.map(c=>[c.set.id,c.set])).values()];
 const data=type==='sets'?(key?{...sets.find(s=>s.id===key),cards:cards.filter(c=>c.set.id===key)}:sets):key?cards.find(c=>c.id===key):cards;
 await route.fulfill({status:data?200:404,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(data||{})});
});
// Synthetic result to validate UI and authorization handling; not real price data.
await p.route('https://cardmochi.com/api/v1/search/**',async route=>{
 if(route.request().headers()['authorization']!=='Bearer test-key')throw Error('Missing test-only header');
 await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({data:[{id:'SV6-049',game:'pokemon',kind:'card',language:'ja',set:'SV6',number:'049',name:{en:'Alakazam'},label:{en:'Regular'},version:'regular',price:{jp:{value:100,currency:'JPY',date:'2026-12-25',confidence:'medium',approx:false}}}]})});
});
await p.goto(process.env.TEST_URL||'http://127.0.0.1:4176/');
await p.getByRole('button',{name:/Alakazam.*Twilight Masquerade/}).click();
await p.getByRole('table').getByText('$304',{exact:true}).waitFor();
await p.getByRole('button',{name:'Abrir impresión japonesa'}).click();
await p.getByRole('heading',{name:/フーディン/}).waitFor();
const link=await p.getByRole('link',{name:/Consultar en PriceCharting/}).getAttribute('href');if(!link.includes('alakazam-49'))throw Error('Incorrect PriceCharting link');
await p.locator('#jp-key').fill('test-key');await p.getByRole('button',{name:'Consultar',exact:true}).click();
await p.getByRole('radio',{name:/Regular/}).check();
await p.getByRole('checkbox',{name:/Confirmo que esta versión/}).check();await p.getByRole('button',{name:'Usar referencia japonesa'}).click();
await p.getByRole('table').getByText('$627',{exact:true}).waitFor();
await p.screenshot({path:'../v012-jp-mobile.png',fullPage:true});
await p.getByRole('button',{name:/Agregar al carrito/}).click();
await p.getByRole('heading',{name:'Mi carrito'}).waitFor();
await p.getByRole('link',{name:'Prices from CardMochi'}).waitFor();
await p.getByText('$627',{exact:true}).first().waitFor();
await p.reload();await p.getByRole('button',{name:/Carrito/}).last().click();await p.getByText('1 carta · Valorización estimada').waitFor();
const store=await p.evaluate(()=>{return JSON.stringify(localStorage)});
if(store.includes('test-key'))throw Error('API key persisted');
await p.getByRole('button',{name:'Inicio',exact:true}).last().click();
await p.getByRole('button',{name:/Mewtwo ex.*30th/}).click();
await p.getByRole('table').getByText('$250',{exact:true}).waitFor();
await p.getByRole('button',{name:'Abrir impresión japonesa'}).click();
await p.getByRole('heading',{name:/ミュウツーex/}).waitFor();
const mewtwoLink=await p.getByRole('link',{name:/Consultar en PriceCharting/}).getAttribute('href');
if(!mewtwoLink.includes('mewtwo-ex-55'))throw Error('Wrong Mewtwo Japanese URL');
if(errors.length)throw Error(errors.join('\n'));
console.log('JP reference, PriceCharting link, CardMochi simulated response, exact user confirmation, CLP, cart, no persistent key: OK');
await b.close();
