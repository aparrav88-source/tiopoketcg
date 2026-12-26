import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {comparisonOptions,familyTargets,isFamilyMatch,getQuotes,type Print} from '../src/comparison.ts';
import {parseJapanListings,type Card,type Lang} from '../src/model.ts';
import {imageCandidates} from '../src/images.ts';
import {parseMatchRecord,marketLanguages,recordMatchesCard,marketLanguageLabel} from '../src/market.ts';
const record=(id:number)=>parseMatchRecord(JSON.parse(readFileSync(new URL('../public/data/match/'+id+'.json',import.meta.url),'utf8')),id)!;
const fixture=JSON.parse(readFileSync(new URL('../src/snapshots.json',import.meta.url),'utf8'));
function make(lang:Lang,id:string):Print{
 const card=structuredClone(fixture[lang+':'+id]) as Card;
 if(lang==='ja'&&['M6a','SV2a'].includes(card.set.id))card.japanListings=parseJapanListings(JSON.parse(readFileSync(new URL('../public/data/jp/'+card.set.id.toUpperCase()+'.json',import.meta.url),'utf8')),card);
 return {lang,card,cached:false};
}
test('M6a Pikachu corresponds to 30th-052, not number matching; dedup TCGplayer and keep Japanese separate',()=>{
 const jp=make('ja','M6a-046'),en=make('en','30th-052'),es=make('es','30th-052'),mx=make('es-mx','30th-052');
 assert.deepEqual(familyTargets(jp).map(t=>t.id),['30th-052','30th-052','30th-052']);
 assert.ok(isFamilyMatch(jp,en,en.card.id));
 assert.equal(isFamilyMatch(jp,make('en','30th-064'),'30th-064'),false);
 const options=comparisonOptions([jp,en,es,mx]);assert.equal(options.length,1);
 const quotes=getQuotes(options[0],[record(716318)]);assert.equal(quotes.length,3);
 assert.equal(quotes.find(q=>q.price.language==='ja')?.price.url,'https://www.tcgplayer.com/product/716848');
 assert.equal(quotes.filter(q=>q.price.language==='unknown').length,0);
 assert.equal(quotes.find(q=>q.price.language==='en')?.price.source,'TCGmatch');
 assert.equal(quotes.find(q=>q.price.language==='en')?.price.value,1350);
});
test('Poké Ball, Master Ball, normal and western generic reverse remain independent',()=>{
 const jp=make('ja','SV2a-025'),en=make('en','sv03.5-025'),es=make('es','sv03.5-025');
 const options=comparisonOptions([jp,en,es]);
 const poke=options.find(o=>o.label==='Poké Ball · Reverse Holo')!,master=options.find(o=>o.label==='Master Ball · Reverse Holo')!;
 assert.ok(poke);assert.ok(master);assert.equal(poke.members.length,1);assert.equal(master.members.length,1);
 assert.equal(getQuotes(poke,[record(517033)])[0].price.url,'https://www.tcgplayer.com/product/566573');
 assert.equal(getQuotes(master,[record(517033)])[0].price.url,'https://www.tcgplayer.com/product/566726');
 assert.ok(options.some(o=>o.label==='Reverse Holo'&&o.members.every(m=>m.print.lang!=='ja')));
});
test('TCGmatch is primary, Korean is discovered, values not mid; variant scope is disclosed',()=>{
 const prints=[make('en','sv06-082'),make('es','sv06-082'),make('ja','SV6-049')];
 const o=comparisonOptions(prints).find(x=>x.label==='Holofoil')!;
 const rows=getQuotes(o,[record(550126)]);
 assert.equal(rows.find(q=>q.price.language==='es')?.price.value,325);
 assert.equal(rows.find(q=>q.price.language==='en')?.price.value,400);
 assert.equal(rows.find(q=>q.price.language==='ko')?.price.value,250);
 assert.equal(rows.find(q=>q.price.language==='ko')?.price.scope,'card');
 assert.equal(marketLanguageLabel('ko'),'Coreano');
 assert.deepEqual(marketLanguages(prints,[record(550126)],rows),['es','en','ja','ko']);
 assert.equal(getQuotes(o,[]).length,0);
 assert.equal(recordMatchesCard(record(716463),prints[0].card),false);
});
test('Mewtwo values match source and TCGplayer Japanese fallback; one line per language',()=>{
 const o=comparisonOptions([make('en','30th-064'),make('es','30th-064'),make('es-mx','30th-064'),make('ja','M6a-055')])[0];
 const rows=getQuotes(o,[record(716463)]);
 assert.equal(rows.length,3);
 const en=rows.find(x=>x.price.language==='en')!.price;
 assert.deepEqual([en.low,en.value,en.high,en.source],[750,1750,4500,'TCGmatch']);
 assert.equal(rows.find(x=>x.price.language==='es')?.price.value,1734);
 assert.equal(rows.find(x=>x.price.language==='ja')?.price.source,'TCGplayer');
 assert.ok(rows.every(x=>x.price.language!=='unknown'));
});
test('exact Japanese SKU images precede base images, missing M6a catalog image resolves CDN',()=>{
 const jp=make('ja','M6a-046'),o=comparisonOptions([jp])[0];
 assert.equal(jp.card.image,undefined);
 assert.equal(imageCandidates(jp.card,'ja',o.members[0].variant)[0].url,'https://tcgplayer-cdn.tcgplayer.com/product/716848_400w.jpg');
 const p=make('ja','SV2a-025'),opts=comparisonOptions([p]),poke=opts.find(x=>x.label==='Poké Ball · Reverse Holo')!;
 assert.equal(imageCandidates(p.card,'ja',poke.members[0].variant)[0].url,'https://tcgplayer-cdn.tcgplayer.com/product/566573_400w.jpg');
 const unrelated={id:'M6a-001',name:'Other'};assert.equal(imageCandidates(unrelated,'ja').length,0);
});

test('Discovered Fuecoco ex has matching TCGdex product and real Chinese/Japanese market rows',()=>{
 const p=make('en','30th-015'),r=record(716448),o=comparisonOptions([p])[0];
 assert.equal(recordMatchesCard(r,p.card),true);
 const quote=getQuotes(o,[r]);
 assert.equal(quote.find(q=>q.price.language==='zh')?.price.value,2000);
 assert.equal(quote.find(q=>q.price.language==='ja')?.price.value,800);
 assert.deepEqual(marketLanguages([p],[r],quote),['es','en','ja','zh']);
});

test('Pikachu Celebrations uses exact TCGmatch product and three language-specific prices; one known finish',()=>{
 const prints=[make('en','cel25-5'),make('es','cel25-5')];
 const [o,...others]=comparisonOptions(prints);
 assert.equal(others.length,0);assert.equal(o.label,'Holofoil');assert.equal(o.members.length,2);
 assert.deepEqual(getQuotes(o,[]),[]);
 const r=record(250303);assert.ok(prints.every(p=>recordMatchesCard(r,p.card)));
 const prices=getQuotes(o,[r]);assert.equal(prices.length,3);
 for(const [lang,low,market,high] of [['es',5000,7625,10000],['en',4500,6250,15000],['ja',12000,13500,15000]]){
  const price=prices.find(q=>q.price.language===lang)!.price;
  assert.deepEqual([price.source,price.currency,price.low,price.value,price.high],['TCGmatch','CLP',low,market,high]);
 }
 assert.equal(prices.find(q=>q.price.language==='ja')?.price.scope,'card');
 assert.deepEqual(marketLanguages(prints,[r],prices),['es','en','ja']);
});

test('Classic Collection printed 4/102 resolves separate SKU and prices from original Base Set',()=>{
 const reprint=make('en','cel25cc-CC002'),original=make('en','base1-4');
 const records=[record(250320),record(42382)];
 assert.equal(recordMatchesCard(records[0],reprint.card),true);
 assert.equal(recordMatchesCard(records[1],reprint.card),false);
 assert.equal(recordMatchesCard(records[0],original.card),false);
 assert.equal(recordMatchesCard(records[1],original.card),true);
 const opts=comparisonOptions([reprint]);assert.equal(opts.length,1);assert.equal(opts[0].label,'Holofoil');
 const q=getQuotes(opts[0],records);assert.equal(q.length,2);
 assert.deepEqual(q.map(q=>[q.price.language,q.price.low,q.price.value,q.price.high,q.price.productId]),[['es',89500,100000,132526,250320],['en',70000,133000,239990,250320]]);
 assert.equal(imageCandidates(reprint.card,'en',opts[0].members[0].variant)[0].url,'https://tcgplayer-cdn.tcgplayer.com/product/250320_400w.jpg');
});
test('Base Set localized variants deduplicate and do not transfer unlimited prices to rare subtypes',()=>{
 const opts=comparisonOptions([make('en','base1-4'),make('es','base1-4')]);
 assert.deepEqual(opts.map(o=>o.label),['Holofoil · Ilimitada','Holofoil · Primera edición','Holofoil · Sin sombra','Holofoil · Copyright 1999-2000']);
 assert.ok(opts.every(o=>o.members.length===2));
 const r=[record(250320),record(42382)];
 const q=getQuotes(opts[0],r);assert.deepEqual(q.map(x=>[x.price.language,x.price.value,x.price.productId,x.price.scope]),[['en',263150,42382,'card'],['es',299995,42382,'card']]);
 assert.ok(opts.slice(1).every(o=>getQuotes(o,r).length===0));
});
