import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
const snapshots=JSON.parse(readFileSync(new URL('../src/snapshots.json',import.meta.url),'utf8'));
const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1280,height:900}});
await p.route('https://api.tcgdex.net/v2/**',async route=>{
 const [,lang,type,key]=new URL(route.request().url()).pathname.split('/').slice(1);
 const cards=Object.entries(snapshots).filter(([id])=>id.startsWith(lang+':')).map(([,c])=>c);
 const sets=[...new Map(cards.map(c=>[c.set.id,c.set])).values()];
 let data=type==='sets'?(key?{...sets.find(s=>s.id===key),cards:cards.filter(c=>c.set.id===key)}:sets):key?cards.find(c=>c.id===key):cards;
 await route.fulfill({status:data?200:404,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(data||{})});
});
await p.goto(process.env.TEST_URL||'http://127.0.0.1:4173/');
await p.locator('#query').fill('TWM EN 082/167');await p.getByRole('button',{name:'Buscar',exact:true}).click();await p.getByRole('button',{name:/Alakazam.*Twilight Masquerade/}).waitFor();
await p.getByRole('button',{name:/Alakazam.*Twilight Masquerade/}).click();await p.getByRole('heading',{name:/Alakazam.*082\/167/}).waitFor();await p.getByRole('button',{name:'Reverse Holo',exact:true}).click();await p.getByRole('table').getByRole('rowheader',{name:/Idioma sin confirmar/}).waitFor();
console.log('Búsqueda por código, ficha y variante: OK');
await p.getByRole('button',{name:'Holofoil',exact:true}).click();await p.getByText(/Impresiones verificadas/).click();await p.getByText(/Japonés SV6-049/).waitFor();console.log('Equivalente japonés integrado: OK');
await b.close();
