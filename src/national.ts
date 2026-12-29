import type {CorpusPrint} from './corpus';
import type {Quote} from './comparison';
export type NationalResult={quote?:Quote;message:string};
export async function queryNational(p:CorpusPrint):Promise<NationalResult>{
 try{
  const cfg=await fetch(import.meta.env.BASE_URL+'tcgmatch-config.json',{cache:'no-store',signal:AbortSignal.timeout(4000)}).then(r=>r.json());
  if(typeof cfg.endpoint!=='string'||!cfg.endpoint.startsWith('https://'))return {message:'Conector TCGmatch no configurado.'};
  const code=p.ref.meta.code; if(!code)return {message:'No hay código de colección verificable.'};
  const url=new URL(cfg.endpoint);url.searchParams.set('code',code);url.searchParams.set('number',p.ref.number);url.searchParams.set('name',p.ref.englishName||p.ref.name);url.searchParams.set('set',p.ref.meta.englishName||p.ref.meta.name);
  const r=await fetch(url,{signal:AbortSignal.timeout(15000),cache:'no-store'}),d=await r.json();
  if(!r.ok||d.status!=='ok')return {message:d.status==='quota'?'Cuota mensual de TCGmatch agotada. Se conservan las otras fuentes.':d.status==='busy'?'TCGmatch está ocupado. Intenta nuevamente.':d.status==='not_found'?'TCGmatch no confirmó una coincidencia exacta.':d.status==='empty'?'Sin publicaciones disponibles en TCGmatch.':'TCGmatch temporalmente no disponible.'};
  if(d.currency!=='CLP'||!Number.isSafeInteger(d.id)||typeof d.market!=='number'||!Number.isFinite(d.market)||d.market<=0||typeof d.checkedAt!=='string'||!Number.isFinite(Date.parse(d.checkedAt)))return {message:'Respuesta de TCGmatch no verificable.'};
  const price={id:'tcgmatch-api:'+d.id,currency:'CLP' as const,value:d.market,low:typeof d.low==='number'?d.low:undefined,high:typeof d.high==='number'?d.high:undefined,source:'TCGmatch',url:'https://tcgmatch.cl/producto/catalogo/'+d.id,date:d.checkedAt,language:'unknown',reference:'general' as const,label:'API oficial TCGmatch · mercado general, sin desglose de idioma ni acabado',variant:'unknown',scope:'card' as const};
  return {quote:{print:p.print,variant:'unknown',price},message:d.cache==='stale'?'TCGmatch devolvió una copia anterior; antigüedad: '+d.age+' s.':d.localCache?'API oficial · consulta guardada, referencia general sin desglose.':'API oficial · referencia general, no por idioma.'};
 }catch{return {message:'TCGmatch no respondió. Se conservan las otras fuentes.'}}
}
