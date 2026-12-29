import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseCorpusJapanPrice,loadCorpusPrices,type CorpusPrint,type Copy} from '../src/corpus.ts';
import {mergeJapanSets,buildSnapshot} from '../scripts/sync-jp-prices.mjs';
import {isAllowedPrice} from '../src/model.ts';
const index=JSON.parse(readFileSync(new URL('../public/data/corpus/japanese.json',import.meta.url),'utf8'));
const snapshot=(code:string)=>JSON.parse(readFileSync(new URL('../public/data/jp/'+code+'.json',import.meta.url),'utf8'));
const normal:Copy={id:'standard',name:'Standard',role:'standard',finish:'non_holo'};
const holo:Copy={id:'standard',name:'Standard',role:'standard',finish:'holo'};
const poke:Copy={id:'poke-ball',name:'Poké Ball pattern',role:'parallel',finish:'reverse_holo'};
const master:Copy={id:'master-ball',name:'Master Ball pattern',role:'parallel',finish:'reverse_holo'};
function item(set:string,num:string,copies:Copy[]):CorpusPrint{
 const row=index.cards.find((r:string[])=>r[0]===set&&r[4]===num);
 assert.ok(row,'Expected real CardCorpus index entry: '+set+' '+num);
 const [id,localId,name,englishName,number,picture,rarity,date,language]=row;
 const meta=index.sets[set];
 return {ref:{set,id:localId,name,englishName,number,picture,rarity,date,language,meta},raw:{variants:copies},print:{lang:'ja',cached:false,card:{id:'cc:'+id+'/'+localId,localId,name,collectorNumber:number,set:{id:set,name:meta.name,cardCount:{official:meta.total,total:meta.total}}}}} as CorpusPrint;
}
test('Actual saved Pokémon Japan price snapshots: normal, Poké Ball and Master Ball remain distinct',()=>{
 const p=item('japanese/pokemon-card-151','025/165',[normal,poke,master]),s=snapshot('SV2A');
 for(const [copy,value,productId] of [[normal,.20,566370],[poke,2.53,566573],[master,216.93,566726]] as const){
  const q=parseCorpusJapanPrice(p,copy,s);
  assert.equal(q?.price.value,value);assert.equal(q?.price.productId,productId);assert.equal(q?.price.language,'ja');assert.equal(q?.price.date,s.sourceUpdated);assert.ok(q&&isAllowedPrice(q.price));
 }
});
test('Actual saved M6a Holofoil restores Pokémon Japan quote and source date',()=>{
 const p=item('japanese/30th-celebration','046/103',[holo]),s=snapshot('M6A'),q=parseCorpusJapanPrice(p,holo,s);
 assert.equal(q?.price.value,1.05);assert.equal(q?.price.productId,716848);assert.equal(q?.price.language,'ja');
 assert.match(q!.price.url,/716848$/);
});
test('Wrong language, set, denominator, name, variant, SKU, duplicate or missing market cannot match',()=>{
 const p=item('japanese/pokemon-card-151','025/165',[normal,poke,master]),s=snapshot('SV2A');
 assert.equal(parseCorpusJapanPrice({...p,print:{...p.print,lang:'en'}},normal,s),undefined);
 assert.equal(parseCorpusJapanPrice(p,normal,{...s,setCode:'SV2D'}),undefined);
 assert.equal(parseCorpusJapanPrice(p,normal,{...s,official:103}),undefined);
 assert.equal(parseCorpusJapanPrice(p,{...normal,id:'other'},s),undefined);
 const mutate=(row:any)=>({...s,cards:{...s.cards,'25':[row]}});
 assert.equal(parseCorpusJapanPrice(p,normal,mutate({...s.cards['25'][0],name:'Raichu - 025/165'})),undefined);
 assert.equal(parseCorpusJapanPrice(p,normal,mutate({...s.cards['25'][0],name:'Pikachu - 025/198'})),undefined);
 assert.equal(parseCorpusJapanPrice(p,normal,mutate({...s.cards['25'][0],market:null})),undefined);
 assert.equal(parseCorpusJapanPrice(p,normal,{...s,cards:{'25':[s.cards['25'][0],{...s.cards['25'][0],productId:111}]} }),undefined);
 assert.equal(parseCorpusJapanPrice(p,normal,s,{set:p.ref.set,cards:{'025':{variants:{standard:{tcgplayer:{product:566573,subtype:'Holofoil'}}}}}}),undefined);
 assert.equal(parseCorpusJapanPrice(p,master,mutate(s.cards['25'][0])),undefined);
});
test('Fallback is independent of both live CardCorpus endpoint failures',async()=>{
 const p=item('japanese/30th-celebration','046/103',[holo]),s=snapshot('M6A'),original=globalThis.fetch;
 let requested=false;
 globalThis.fetch=async(input)=>{
  const url=String(input);
  if(url.startsWith('https://'))throw Error('Simulated upstream failure');
  if(url.includes('jp-catalog/')){requested=true;return Response.json({schema:1,sets:{M6A:s}})}
  return new Response('',{status:404});
 };
 try{const result=await loadCorpusPrices({primary:p,members:[p],partial:false},holo);assert.ok(requested);assert.equal(result.quotes[0]?.price.value,1.05);assert.equal(result.quotes[0]?.price.language,'ja');assert.equal(result.partial,true)}
 finally{globalThis.fetch=original}
});
test('M7 is added from the actual CardCorpus index even when TCGdex lacks it; conflicting counts are excluded',()=>{
 const full=mergeJapanSets([{id:'SV2a',cardCount:{official:165}}],index);
 const m7=full.find((s:any)=>s.id==='M7');
 assert.equal(m7?.cardCount.official,78);
 assert.equal(mergeJapanSets([{id:'M7',cardCount:{official:77}}],index).find((s:any)=>s.id==='M7'),undefined);
 assert.equal(full.filter((s:any)=>s.id==='SV2A').length,1);
});
test('M7 sync and quote flow with mock prices (not published or represented as real prices)',()=>{
 const set=mergeJapanSets([],index).find((s:any)=>s.id==='M7'),group={groupId:24956,abbreviation:'m7',categoryId:85};
 const products={success:true,results:[{productId:1,name:'Bellsprout',categoryId:85,groupId:24956,extendedData:[{name:'Number',value:'001/078'}]},{productId:2,name:'Weepinbell',categoryId:85,groupId:24956,extendedData:[{name:'Number',value:'002/078'}]}]};
 const prices={success:true,results:[{productId:1,subTypeName:'Normal',marketPrice:1,lowPrice:.5,highPrice:2},{productId:2,subTypeName:'Normal',marketPrice:2,lowPrice:1,highPrice:3}]};
 const s=buildSnapshot({set,group,products,prices,stamp:'2026-12-28T20:05:28Z'});
 for(const [n,expected] of [['001/078',1],['002/078',2]] as const){const p=item('japanese/aura-seeker',n,[normal]);assert.equal(parseCorpusJapanPrice(p,normal,s)?.price.value,expected)}
});
