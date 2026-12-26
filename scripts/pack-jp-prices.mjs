/** Compact already verified Japanese snapshots for repository upload and
 * client fetching. No provider requests. Keep last verified set per code. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=path.join(root,'public/data/jp'),out=path.join(root,'public/data/jp-catalog');
export const jpBucket=code=>[...code].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,0)%16;
const read=async f=>{try{return JSON.parse(await fs.readFile(f,'utf8'))}catch{return null}};
const save=async(f,o)=>{await fs.writeFile(f+'.tmp',JSON.stringify(o));await fs.rename(f+'.tmp',f)};
await fs.mkdir(out,{recursive:true});
const sets=new Map();
function add(record){
 if(record?.schema!==1||typeof record.setCode!=='string'||!/^\w[\w.]{0,23}$/.test(record.setCode)||!Number.isInteger(record.official)||!Number.isFinite(Date.parse(record.sourceUpdated))||!record.cards||typeof record.cards!=='object')return;
 const old=sets.get(record.setCode);
 if(!old||Date.parse(record.sourceUpdated)>=Date.parse(old.sourceUpdated))sets.set(record.setCode,record);
}
for(let i=0;i<16;i++){const r=await read(path.join(out,i+'.json'));if(r?.schema===1)for(const s of Object.values(r.sets||{}))add(s)}
for(const f of await fs.readdir(source))if(/^[A-Z0-9.]+\.json$/.test(f))add(await read(path.join(source,f)));
const buckets=Array.from({length:16},()=>({schema:1,sets:{}}));
for(const [code,r] of sets)buckets[jpBucket(code)].sets[code]=r;
for(let b=0;b<16;b++)await save(path.join(out,b+'.json'),buckets[b]);
let cards=0,priced=0,variants=0;
for(const r of sets.values())for(const v of Object.values(r.cards)){cards++;if(v.some(x=>typeof x.market==='number'&&x.market>0))priced++;variants+=v.filter(x=>typeof x.market==='number'&&x.market>0).length}
console.log('Japanese compact catalog:',{sets:sets.size,cardNumbers:cards,pricedCardNumbers:priced,pricedVariants:variants});
