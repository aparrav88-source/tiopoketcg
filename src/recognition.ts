// Read all available text, then corroborate the collector number and code.
// The position of the text is evidence, never a requirement for an era.
export type Zone='left'|'right'|'top-left'|'top-right'|'middle'|'art'|'footer'|'whole';
export type Reading={text:string;zone:Zone};
export type Evidence={query:string;confidence:'high'|'medium'|'low';eraHint:string;secret:boolean;number?:string;code?:string;observations:number};
const normalized=(s:string)=>s.toUpperCase().replace(/\s*\/\s*/g,'/').replace(/\b3OC\b/g,'30C');
export const scanNumberKey=(s:string)=>s.toUpperCase().split('/').map(x=>x.replace(/^(\D*)0+(?=\d)/,'$1')).join('/');
const JP='(?:SV|SM|XY|S|M|BW)\\d{1,2}[A-Z]?';
const WEST='([A-Z0-9]{2,6})\\s+(EN|ES|LA)';
const PROMO='SVP|SWSH|SM|XY|BW|MEP';
function codeIn(text:string,side:'before'|'after'){
 const pattern=side==='before'?{start:'\\b',end:'\\s*[\\]\\):.,-]*\\s*$'}:{start:'^\\s*[\\[(:.,-]*\\s*',end:'\\b'};
 const western=text.match(new RegExp(pattern.start+WEST+pattern.end));
 if(western)return western[1]+' '+western[2];
 const jp=text.match(new RegExp(pattern.start+'('+JP+')'+pattern.end));
 if(jp)return jp[1]+' JP';
 const promo=text.match(new RegExp(pattern.start+'('+PROMO+')'+pattern.end));
 if(promo)return promo[1];
}
function tally(map:Map<string,Set<number>>,key:string,i:number){
 const reads=map.get(key)||new Set<number>();reads.add(i);map.set(key,reads);
}
export function scanEvidence(readings:Reading[],preferJapanese=false):Evidence{
 const numbers=new Map<string,{number:string;reads:Set<number>;zones:Set<Zone>;codes:Map<string,Set<number>>}>();
 const globalCodes=new Map<string,Set<number>>();
 for(const [i,r] of readings.entries()){
  const t=normalized(r.text);
  for(const m of t.matchAll(new RegExp('\\b'+WEST+'\\b','g')))tally(globalCodes,m[1]+' '+m[2],i);
  for(const m of t.matchAll(new RegExp('\\b('+JP+')\\b','g')))tally(globalCodes,m[1]+' JP',i);
  const ratios=[...t.matchAll(/\b([A-Z]{0,3}\d{1,4})\/([A-Z]{0,3}\d{1,4})\b/g)];
  const promos=ratios.length?[]:[...t.matchAll(new RegExp('\\b('+PROMO+')\\s+(?:(EN|ES|LA)\\s+)?([A-Z]{0,2}\\d{1,4})\\b','g'))];
  for(const token of [...ratios.map(m=>({m,number:m[0],code:undefined as string|undefined})),...promos.map(m=>({m,number:m[3],code:m[1]+(m[2]?' '+m[2]:'')}))]){
   const {m,number}=token,key=scanNumberKey(number),position=m.index||0;
   const before=t.slice(Math.max(0,position-45),position),after=t.slice(position+m[0].length,position+m[0].length+45);
   const code=token.code||codeIn(before,'before')||codeIn(after,'after');
   const v=numbers.get(key)||{number,reads:new Set<number>(),zones:new Set<Zone>(),codes:new Map<string,Set<number>>()};
   v.reads.add(i);v.zones.add(r.zone);
   if(code){tally(v.codes,code,i);tally(globalCodes,code,i)}
   numbers.set(key,v);
  }
 }
 const ranked=[...numbers.values()].sort((a,b)=>b.reads.size-a.reads.size||b.zones.size-a.zones.size);
 if(!ranked.length)return {query:'',confidence:'low',eraHint:'No determinada',secret:false,observations:0};
 const v=ranked[0],n=v.number,unique=ranked.length===1||v.reads.size>ranked[1].reads.size;
 const ordered=[...v.codes].sort((a,b)=>b[1].size-a[1].size);
 const adjacent=ordered[0]&&ordered[0][1].size>=2&&(!ordered[1]||ordered[0][1].size>ordered[1][1].size)?ordered[0][0]:undefined;
 // A code printed elsewhere on the same card can be associated only if
 // both pieces of evidence are repeated and there is no competing code.
 const anywhere=[...globalCodes].filter(([,ids])=>ids.size>=2);
 const prefix=unique&&anywhere.length<=1?(adjacent||(v.reads.size>=2&&anywhere.length===1?anywhere[0][0]:'')):'';
 const candidate=ordered[0]?.[0]||'';
 const code=prefix?prefix.split(' ')[0]:undefined;
 const query=[prefix,(!prefix&&(preferJapanese||candidate.endsWith(' JP')))?'JP':'',n].filter(Boolean).join(' ');
 const [a,b]=n.split('/').map(Number);
 const confidence=prefix&&unique&&v.reads.size>=2?'high':unique?'medium':'low';
 const eraHint=prefix.endsWith(' JP')?'Japonesa (código leído)':/\b(EN|ES|LA)$/.test(prefix)?'Moderna (código e idioma)':v.zones.has('right')&&!v.zones.has('left')?'Diseño histórico posible':'Era sin confirmar';
 return {query,confidence,eraHint,secret:Number.isFinite(a)&&Number.isFinite(b)&&a>b,number:n,code,observations:v.reads.size};
}
export const canAutoSearch=(e:Evidence)=>!!e.query&&e.confidence!=='low'&&e.observations>=2;
export const canOpenDirectly=(e:Evidence)=>canAutoSearch(e)&&e.confidence==='high';
// Entire frame first; overlapping tiles cover both sides, top, middle and bottom.
// The border hint only controls order of supplemental reads.
export function scanZones(modernHint:boolean):{zone:Zone;rect:[number,number,number,number]}[]{
 const left={zone:'left' as const,rect:[0,0.42,0.65,0.58] as [number,number,number,number]};
 const right={zone:'right' as const,rect:[0.35,0.42,0.65,0.58] as [number,number,number,number]};
 return [{zone:'whole',rect:[0,0,1,1]},
  ...(modernHint?[left,right]:[right,left]),
  {zone:'top-left',rect:[0,0,0.65,0.58]},{zone:'top-right',rect:[0.35,0,0.65,0.58]},
  {zone:'middle',rect:[0,0.25,1,0.5]},{zone:'footer',rect:[0,0.69,1,0.31]}];
}
