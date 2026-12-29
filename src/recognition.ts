// OCR evidence is never treated as a visual classification by itself.
export type Zone='left'|'right'|'art'|'footer'|'whole';
export type Reading={text:string;zone:Zone};
export type Evidence={query:string;confidence:'high'|'medium'|'low';eraHint:string;secret:boolean;number?:string;code?:string};
const normalized=(s:string)=>s.toUpperCase().replace(/\s*\/\s*/g,'/').replace(/\b3OC\b/g,'30C');
export function scanEvidence(readings:Reading[],preferJapanese=false):Evidence{
 const numbers=new Map<string,{count:number;zones:Set<Zone>;codes:Map<string,number>;lang:string}>();
 for(const r of readings){
  const t=normalized(r.text);
  const ratios=[...t.matchAll(/\b([A-Z]{0,3}\d{1,4})\/([A-Z]{0,3}\d{1,4})\b/g)];
  const tokens=ratios.length?ratios:[...t.matchAll(/\b(?:SVP|SWSH|SM|XY|BW|MEP)\s+([A-Z]{0,2}\d{1,4})\b/g)];
  for(const m of tokens){
   const n=ratios.length?m[0]:m[1];const before=t.slice(Math.max(0,(m.index||0)-40),m.index||0);
   const near=ratios.length?before:m[0].slice(0,m[0].length-m[1].length);
   const jp=near.match(/\b((?:SV|SM|XY|S|M|BW)\d{1,2}[A-Z]?)\s*[\]\):.-]*\s*$/)?.[1];
   const western=near.match(/\b([A-Z0-9]{2,6})\s*(EN|ES|LA)\s*[\]\):.-]*\s*$/);
   const code=jp||western?.[1]||near.match(/\b(SVP|SWSH|MEP|SM|XY|BW)\s*$/)?.[1];
   const lang=jp?'JP':western?.[2]||'';
   const key=n.toUpperCase();const v=numbers.get(key)||{count:0,zones:new Set<Zone>(),codes:new Map<string,number>(),lang:''};
   v.count++;v.zones.add(r.zone);if(code){const label=code+(lang?' '+lang:'');v.codes.set(label,(v.codes.get(label)||0)+1)}if(lang)v.lang=lang;numbers.set(key,v);
  }
 }
 const ranked=[...numbers].sort((a,b)=>b[1].zones.size-a[1].zones.size||b[1].count-a[1].count);
 if(!ranked.length)return {query:'',confidence:'low',eraHint:'No determinada',secret:false};
 const [n,v]=ranked[0];const best=[...v.codes].sort((a,b)=>b[1]-a[1])[0];const confirmed=best&&best[1]>=2;
 const prefix=confirmed?best[0]:'';const unique=ranked.length===1||v.count>ranked[1][1].count;
 const code=confirmed?prefix.split(' ')[0]:undefined;
 const query=[prefix,(!prefix&&(preferJapanese||v.lang==='JP'))?'JP':'',n].filter(Boolean).join(' ');
 const [a,b]=n.split('/').map(Number);const confidence=confirmed&&unique&&v.count>=2?'high':unique?'medium':'low';
 const eraHint=prefix.endsWith(' JP')?'Japonesa (código leído)':/\b(EN|ES|LA)$/.test(prefix)?'Moderna (código e idioma)':v.zones.has('right')&&!v.zones.has('left')?'Diseño histórico posible':'Era sin confirmar';
 return {query,confidence,eraHint,secret:Number.isFinite(a)&&Number.isFinite(b)&&a>b,number:n,code};
}
// Search both lower corners, illustration edge, footer, and entire image.
// Border color is only a reading-order hint, never an era conclusion.
export function scanZones(modernHint:boolean):{zone:Zone;rect:[number,number,number,number]}[]{
 const left=[{zone:'left' as const,rect:[0.06,0.90,0.52,0.095] as [number,number,number,number]},{zone:'left' as const,rect:[0,0.73,0.65,0.27] as [number,number,number,number]}];
 const right=[{zone:'right' as const,rect:[0.43,0.89,0.57,0.11] as [number,number,number,number]},{zone:'right' as const,rect:[0.40,0.67,0.60,0.33] as [number,number,number,number]}];
 return [...(modernHint?[...left,...right]:[...right,...left]),{zone:'art',rect:[0.57,0.36,0.43,0.26]},{zone:'footer',rect:[0,0.62,1,0.38]},{zone:'whole',rect:[0,0,1,1]}];
}
