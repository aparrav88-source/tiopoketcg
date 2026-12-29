// CardCorpus metadata, CC BY 4.0 (see NOTICE). No copyrighted image files downloaded.
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
const host='https://pokemon.cardcorpus.com/v1/', dir='public/data/corpus';
const catalogs=['english','spanish','latin-american-spanish','japanese'];
const local=process.env.CORPUS_INPUT_DIR;
const read=async path=>{if(local)return JSON.parse(await readFile(local+'/'+path,'utf8'));const r=await fetch(host+path,{signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error(path+' '+r.status);return r.json()};
const histDir='.cache/corpus-recent';await mkdir(dir,{recursive:true});await mkdir(histDir,{recursive:true});
let history;try{history=JSON.parse(await readFile(histDir+'/history.json','utf8'))}catch{}
let latest=[];
for(const catalog of catalogs){
 const [s,c]=await Promise.all([read('sets/'+catalog+'.json'),read('cards/'+catalog+'.json')]);
 if(s.catalog!==catalog||c.catalog!==catalog||s.sets.length!==s.setCount||c.cards.length!==c.cardCount||c.cardCount<100)throw Error('Invalid corpus '+catalog);
 const sets=Object.fromEntries(s.sets.map(x=>[x.id,{name:x.name,englishName:x.englishName,code:x.code,printedCode:x.printedCode,era:x.era?.name,total:x.printedTotal,date:x.released?.date,symbol:x.symbol,language:x.language}]));
 const cards=c.cards.filter(x=>sets[x.set]&&['en','ja','es','es-419'].includes(x.language)||sets[x.set]&&catalog==='latin-american-spanish'&&x.language==='es-MX').map(x=>[x.set,x.id,x.name,x.englishName||x.name,x.number?.printed||x.number?.short||x.id,x.picture?.front?.image||'',x.rarity||'',x.released?.date||sets[x.set].date||'',x.language]);
 const output={schema:1,catalog,checkedAt:new Date().toISOString(),sets,cards};
 await writeFile(dir+'/'+catalog+'.tmp',JSON.stringify(output));await rename(dir+'/'+catalog+'.tmp',dir+'/'+catalog+'.json');
 if(catalog==='english'||catalog==='japanese')latest.push(...cards.filter(x=>x[7]&&x[5]&&x[7]<=new Date().toISOString().slice(0,10)).map(x=>({set:x[0],id:x[1],name:x[2],englishName:x[3],number:x[4],picture:x[5],rarity:x[6],date:x[7],language:x[8],meta:sets[x[0]]})));
 console.log(catalog, cards.length);
}
latest.sort((a,b)=>b.date.localeCompare(a.date)||a.set.localeCompare(b.set)||a.number.localeCompare(b.number,undefined,{numeric:true}));
const unique=[];for(const x of latest){if(unique.length===5)break;if(!unique.some(y=>y.set===x.set&&y.id===x.id))unique.push(x)}
const now=new Date().toISOString(),key=x=>x.set+'/'+x.id,previous=new Set(history?.keys||[]),current=new Map(latest.map(x=>[key(x),x]));
const observed=history?.keys?[...latest.filter(x=>!previous.has(key(x))).map(x=>({...x,observedAt:now})),...(history.observed||[]).filter(x=>current.has(key(x)))].sort((a,b)=>b.observedAt.localeCompare(a.observedAt)||b.date.localeCompare(a.date)).slice(0,5):[];
const home=[...observed,...unique.filter(x=>!observed.some(y=>key(y)===key(x)))].slice(0,5);
await writeFile(dir+'/recent.json',JSON.stringify({schema:1,mode:observed.length?'observed':'released',cards:home,checkedAt:now}));
await writeFile(histDir+'/history.json',JSON.stringify({keys:[...current.keys()],observed}));
