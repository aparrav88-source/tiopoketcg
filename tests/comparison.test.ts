import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {comparisonOptions,familyTargets,isFamilyMatch,getQuotes,memberKey,type Print} from '../src/comparison.ts';
import {parseJapanListings,type Card,type Lang} from '../src/model.ts';
import {imageCandidates} from '../src/images.ts';
import {manualMatchPrice} from '../src/japanese.ts';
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
 const quotes=getQuotes(options[0],{});assert.equal(quotes.length,2);
 assert.equal(quotes.find(q=>q.price.language==='ja')?.price.url,'https://www.tcgplayer.com/product/716848');
 assert.equal(quotes.filter(q=>q.price.language==='unknown').length,1);
 assert.equal(quotes.find(q=>q.price.language==='unknown')?.price.url,'https://www.tcgplayer.com/product/716318');
});
test('Poké Ball, Master Ball, normal and western generic reverse remain independent',()=>{
 const jp=make('ja','SV2a-025'),en=make('en','sv03.5-025'),es=make('es','sv03.5-025');
 const options=comparisonOptions([jp,en,es]);
 const poke=options.find(o=>o.label==='Poké Ball · Reverse Holo')!,master=options.find(o=>o.label==='Master Ball · Reverse Holo')!;
 assert.ok(poke);assert.ok(master);assert.equal(poke.members.length,1);assert.equal(master.members.length,1);
 assert.equal(getQuotes(poke,{})[0].price.url,'https://www.tcgplayer.com/product/566573');
 assert.equal(getQuotes(master,{})[0].price.url,'https://www.tcgplayer.com/product/566726');
 assert.ok(options.some(o=>o.label==='Reverse Holo'&&o.members.every(m=>m.print.lang!=='ja')));
});
test('manual prices remain exact per language and variant, low high validated',()=>{
 const options=comparisonOptions([make('en','30th-052'),make('es','30th-052'),make('es-mx','30th-052'),make('ja','M6a-046')]);
 const o=options[0],en=o.members.find(x=>x.print.lang==='en')!,es=o.members.find(x=>x.print.lang==='es')!;
 const quote=(m:typeof en,v:number)=>manualMatchPrice(m.print.card,m.print.lang,m.variant,v,'2026-12-25',true,v-100,v+100)!;
 const rows=getQuotes(o,{[memberKey(en)]:quote(en,1000),[memberKey(es)]:quote(es,1200)});
 assert.equal(rows.find(q=>q.price.language==='es')?.price.value,1200);assert.equal(rows.find(q=>q.price.language==='en')?.price.value,1000);
 assert.equal(manualMatchPrice(en.print.card,'en',en.variant,1000,'2026-12-25',true,1200),undefined);
});
test('exact Japanese SKU images precede base images, missing M6a catalog image resolves CDN',()=>{
 const jp=make('ja','M6a-046'),o=comparisonOptions([jp])[0];
 assert.equal(jp.card.image,undefined);
 assert.equal(imageCandidates(jp.card,'ja',o.members[0].variant)[0].url,'https://tcgplayer-cdn.tcgplayer.com/product/716848_400w.jpg');
 const p=make('ja','SV2a-025'),opts=comparisonOptions([p]),poke=opts.find(x=>x.label==='Poké Ball · Reverse Holo')!;
 assert.equal(imageCandidates(p.card,'ja',poke.members[0].variant)[0].url,'https://tcgplayer-cdn.tcgplayer.com/product/566573_400w.jpg');
 const unrelated={id:'M6a-001',name:'Other'};assert.equal(imageCandidates(unrelated,'ja').length,0);
});
