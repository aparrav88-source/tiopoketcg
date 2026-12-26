/** Keep a dated fallback for whichever five cards the home feed contains.
 * No ranking by price, no replacement of an unpriced newly added card. */
import fs from 'node:fs/promises';
const dir=new URL('../public/data/',import.meta.url);
const feed=JSON.parse(await fs.readFile(new URL('recent.json',dir),'utf8'));
const out=new URL('recent-details.json',dir);
let old={};try{old=JSON.parse(await fs.readFile(out,'utf8')).cards||{}}catch{}
const cards={};await Promise.allSettled(feed.cards.map(async c=>{
 if(!['en','ja'].includes(c.lang)||typeof c.id!=='string')return;
 const key=c.lang+':'+c.id;
 try{
  const r=await fetch('https://api.tcgdex.net/v2/'+c.lang+'/cards/'+encodeURIComponent(c.id),{headers:{'User-Agent':'tiopoketcg/0.1.10'},signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error('HTTP '+r.status);const d=await r.json();
  if(d.id!==c.id||d.localId!==c.localId||d.set?.id!==c.set?.id)throw Error('Unexpected card identity');cards[key]=d;
 }catch(e){if(old[key]?.id===c.id&&old[key]?.set?.id===c.set?.id)cards[key]=old[key];console.warn(key,e.message)}
}));
const tmp=new URL('recent-details.json.tmp',dir);await fs.writeFile(tmp,JSON.stringify({schema:1,checkedAt:new Date().toISOString(),cards}));await fs.rename(tmp,out);console.log('Verified recent details:',Object.keys(cards).length,'/',feed.cards.length);
