/** Detect newly observed IDs from the two independent TCGdex card catalogs.
 * A first run or no observed additions uses the most recently released set;
 * it never claims set release dates or updated timestamps are creation dates.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const cache=path.join(root,'.cache/tcg-recent'),out=path.join(root,'public/data/recent.json');
const langs=['en','ja'],api='https://api.tcgdex.net/v2';
const read=async f=>{try{return JSON.parse(await fs.readFile(f,'utf8'))}catch{return null}};
const save=async(f,data)=>{await fs.mkdir(path.dirname(f),{recursive:true});await fs.writeFile(f+'.tmp',JSON.stringify(data));await fs.rename(f+'.tmp',f)};
const validId=x=>typeof x==='string'&&/^[a-z0-9._-]{1,70}$/i.test(x);
export const setId=c=>c?.id?.endsWith('-'+c.localId)?c.id.slice(0,-(c.localId.length+1)):'';
const validCard=c=>typeof c?.id==='string'&&c.id.length>0&&c.id.length<=100&&typeof c.localId==='string'&&typeof c.name==='string'&&validId(setId(c));
const isoDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))?x:null;
export function addedCards(previous,now,lang){
 if(!Array.isArray(now)||!now.length||now.some(c=>!validCard(c)))throw Error('Invalid catalog '+lang);
 if(previous&&now.length<previous.length*.85)throw Error('Unexpectedly incomplete catalog '+lang);
 const seen=new Set(previous||[]);
 return previous?now.filter(c=>!seen.has(c.id)).map(c=>({...c,lang})):[];
}
const result=(c,s,lang)=>({id:c.id,localId:c.localId,name:c.name,image:c.image,lang,set:{id:s.id,name:s.name,cardCount:s.cardCount},releaseDate:isoDate(s.releaseDate)});
export function fiveReleased(sets,today){
 const eligible=sets.filter(x=>isoDate(x.set.releaseDate)&&x.set.releaseDate<=today&&Array.isArray(x.set.cards)&&x.set.cards.length);
 eligible.sort((a,b)=>b.set.releaseDate.localeCompare(a.set.releaseDate)||a.lang.localeCompare(b.lang)||a.set.id.localeCompare(b.set.id));
 const cards=[];
 for(const {lang,set} of eligible)for(const c of set.cards){
  if(validCard(c)&&setId(c)===set.id)cards.push(result(c,set,lang));
  if(cards.length===5)return cards;
 }
 return cards;
}
export function mergeObserved(newCards,oldCards,stamp){
 const sorted=[...newCards].sort((a,b)=>String(b.releaseDate||'').localeCompare(String(a.releaseDate||''))||a.id.localeCompare(b.id));
 const map=new Map();
 for(const c of [...sorted.map(c=>({...c,observedAt:stamp})),...oldCards])if(!map.has(c.lang+':'+c.id))map.set(c.lang+':'+c.id,c);
 return [...map.values()].slice(0,5);
}
const fixture=process.env.TCGRECENT_FIXTURES;
async function get(lang,p){
 if(fixture){
  const name=p==='cards'?'cards-'+lang+'.json':p.startsWith('sets?')?'sets-'+lang+'.json':'set-'+lang+'-'+p.slice(5)+'.json';
  const x=await read(path.join(fixture,name));if(!x)throw Error('Fixture missing '+name);return x;
 }
 const r=await fetch(api+'/'+lang+'/'+p,{headers:{'User-Agent':'tiopoketcg/0.1.9'},signal:AbortSignal.timeout(35000)});
 if(!r.ok)throw Error('TCGdex HTTP '+r.status);return r.json();
}
async function main(){
 const stamp=new Date().toISOString(),today=stamp.slice(0,10);
 const old=await read(path.join(cache,'baseline.json'))||await read(path.join(root,'scripts/recent-baseline.json'));
 const previous=await read(path.join(cache,'recent.json'))||await read(out);
 if(previous)await save(out,previous);
 if(!fixture&&old?.checkedAt&&Date.now()-Date.parse(old.checkedAt)<20*3600e3){console.log('Recent catalog check already made');return}
 const now={schema:1,checkedAt:stamp,ids:{}},additions=[],setCache=new Map();
 for(const lang of langs){
  const cards=await get(lang,'cards');const changed=addedCards(old?.ids?.[lang],cards,lang);
  now.ids[lang]=[...new Set(cards.map(c=>c.id))];
  additions.push(...changed);
 }
 async function detail(lang,id){
  if(!validId(id))throw Error('Invalid set id');
  const key=lang+':'+id;if(!setCache.has(key))setCache.set(key,await get(lang,'sets/'+encodeURIComponent(id)));
  return setCache.get(key);
 }
 let cards=[],mode='released';
 if(additions.length){
  // Determine the dates for the newly seen collection IDs, not the card's last update.
  const candidates=[];
  const addedSets=[...new Set(additions.map(c=>c.lang+':'+setId(c)))];
  // Reject unusually large catalog jumps rather than publish unverified additions.
  if(addedSets.length>100)throw Error('Large catalog change; preserving prior snapshot for manual review');
  for(const c of additions){const s=await detail(c.lang,setId(c));if(s.cards?.some(x=>x.id===c.id))candidates.push(result(c,s,c.lang))}
  if(candidates.length){mode='observed';cards=mergeObserved(candidates,previous?.cards||[],stamp)}
 }else if(previous?.mode==='observed'&&!fixture){
  // Retain last actual observed additions, with their observation timestamps.
  mode='observed';cards=previous.cards;
 }
 if(!cards.length){
  const newest=[];
  for(const lang of langs){
   const list=await get(lang,'sets?sort:field=releaseDate&sort:order=DESC&pagination:page=1&pagination:itemsPerPage=8');
   for(const s of list){
    try{const full=await detail(lang,s.id);if(full?.releaseDate&&full.releaseDate<=today){newest.push({lang,set:full});break}}catch(e){if(!fixture)throw e}
   }
  }
  cards=fiveReleased(newest,today);
 }
 if(!cards.length)throw Error('No recent cards validated');
 const data={schema:1,source:'TCGdex',mode,checkedAt:stamp,cards};
 await save(out,data);await save(path.join(cache,'recent.json'),data);
 await save(path.join(cache,'baseline.json'),now);
 if(fixture)await save(path.join(root,'scripts/recent-baseline.json'),now);
 console.log('Recent cards:',cards.length,mode,'observed additions:',additions.length);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.warn(e.message);process.exitCode=1});
