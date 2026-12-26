import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recordFromPage,robotsAllows,setCandidates} from '../scripts/sync-match-prices.mjs';
import {parseMatchRecord,marketCode,marketLanguageLabel} from '../src/market.ts';
const target={catalogId:332261,productId:716463,number:'064/128',setCode:'30C',artist:'5ban Graphics'};
const c={_id:332261,tcg:{_id:'pokemon'},type:'card',cardInfo:{code:'064/128',artist:'5ban Graphics'},set:{code:'30C'},updatedAt:'2026-12-25T06:33:08.258Z',markets:{tcgplayer:{id:'716463',printings:[{subTypeName:'Holofoil'}]},tcgmatch:{byLanguage:{english:{prices:{low:750,mid:2000,high:4500,market:1750}},spanish:{prices:{low:1200,mid:1990,high:3400,market:1734}},korean:{prices:{low:250,mid:250,high:250}},unknown:{prices:{market:99}}}}}};
const html=(p:unknown)=>'<script id="__NEXT_DATA__" type="application/json">'+JSON.stringify({props:{pageProps:p}})+'</script>';
test('Extracts only public by-language market, never uses listed median; validates identity',()=>{
 const r=recordFromPage(html({catalog:c}),target,'2026-12-25T20:00:00Z');
 assert.deepEqual(r.rows.map(x=>[x.language,x.market]),[['english',1750],['spanish',1734]]);
 assert.throws(()=>recordFromPage(html({catalog:c}),{...target,number:'065/128'}));
 assert.throws(()=>recordFromPage(html({catalog:c}),{...target,productId:1}));
 assert.throws(()=>recordFromPage(html({catalog:c}),{...target,setCode:'TWM'}));
 assert.throws(()=>recordFromPage(html({product:{catalog:c}}),target));
 assert.equal(parseMatchRecord(r,716463)?.rows.length,2);
 assert.equal(parseMatchRecord(r,716318),undefined);
});
test('Respects source robots rules; only catalog paths allowed',()=>{
 const robots='User-agent: Storebot-Google\nDisallow:\n\nUser-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /checkout';
 assert.equal(robotsAllows(robots,'/producto/catalogo/332261'),true);
 assert.equal(robotsAllows(robots,'/api/catalog'),false);
 assert.equal(robotsAllows(robots,'/checkout'),false);
 assert.equal(robotsAllows('User-agent: *\nDisallow: /','/producto/catalogo/1'),false);
 assert.equal(robotsAllows('', '/producto/catalogo/1'),false);
});
test('Only exact public Pokémon product listings are discoverable',()=>{
 const data={tcgSlug:'pokemon',set:{code:'30C'},singles:{items:[{id:332261,type:'card',cardCode:'064/128',image:'https://tcgplayer-cdn.tcgplayer.com/product/716463_in_1000x1000.jpg'},{id:9,type:'sealed',cardCode:'064/128',image:'https://tcgplayer-cdn.tcgplayer.com/product/716463_in_1000x1000.jpg'},{id:42,type:'card',cardCode:'064/128',image:'https://example.com/product/716463_x.jpg'}]}};
 assert.deepEqual(setCandidates(html(data)),[{catalogId:332261,productId:716463,number:'064/128',setCode:'30C',listingsCount:0}]);
});
test('Every reported language is recognized or labelled from the source, unknown omitted',()=>{
 assert.equal(marketCode('korean'),'ko');assert.equal(marketLanguageLabel('ko'),'Coreano');
 assert.equal(marketCode('traditional chinese'),'zh-Hant');
 assert.equal(marketCode('unknown'),undefined);assert.equal(marketCode('other'),undefined);
 assert.equal(marketCode('thai'),'th');
});
