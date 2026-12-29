import {useEffect,useState} from 'react';
import {type Family,type Copy,validCopies,copyImage,loadCorpusPrices,type CorpusPrices} from './corpus';
import CardImage from './CardImage';
import PricePanel from './PricePanel';
import type {Quote} from './comparison';
import type {Rates} from './exchange';
import {queryNational,type NationalResult} from './national';
const copyLabel=(v:Copy)=>({Standard:"Estándar","Master Ball pattern":"Patrón Master Ball","Poké Ball pattern":"Patrón Poké Ball"} as Record<string,string>)[v.name]||v.name;
const copyTell=(v:Copy)=>v.id==="master-ball"?"Brillo con el patrón Master Ball (M en las Poké Balls).":v.id==="poke-ball"?"Brillo con el patrón Poké Ball.":v.id==="non-holo"?"Sin brillo holográfico.":v.tell?.text;
export default function CorpusDetail({family,rates,fxLoading,onAdd}:{family:Family;rates:Rates;fxLoading:boolean;onAdd:(q:Quote)=>void}){
 const p=family.primary,copies=validCopies(p);
 const [copy,setCopy]=useState<Copy|undefined>(copies.length===1?copies[0]:undefined);
 const [ask,setAsk]=useState(copies.length>1),[prices,setPrices]=useState<CorpusPrices>({quotes:[],partial:family.partial}),[loading,setLoading]=useState(true),[national,setNational]=useState<NationalResult>(),[nationalLoading,setNationalLoading]=useState(false);
 useEffect(()=>{let active=true;setLoading(true);setPrices({quotes:[],partial:family.partial});void loadCorpusPrices(family,copy).then(x=>{if(active){setPrices(x);setLoading(false)}}).catch(()=>{if(active){setPrices({quotes:[],partial:true});setLoading(false)}});return()=>{active=false}},[family,copy]);
 const card={...p.print.card,image:copy?copyImage(p,copy):p.print.card.image};
 const option=copy?{id:copy.id,label:copy.name,members:[{print:p.print,variant:copy.id}]}:undefined;
 const [config,setConfig]=useState(false);
 useEffect(()=>{let active=true;fetch(import.meta.env.BASE_URL+'tcgmatch-config.json',{signal:AbortSignal.timeout(4000),cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>{if(active)setConfig(typeof v?.endpoint==='string'&&v.endpoint.startsWith('https://'))}).catch(()=>{});return()=>{active=false}},[]);
 useEffect(()=>{if(!config||!copy)return;let active=true;setNationalLoading(true);void queryNational(family.primary).then(x=>{if(active)setNational(x)}).finally(()=>{if(active)setNationalLoading(false)});return()=>{active=false}},[config,family,copy]);
 const general=national?.quote||prices.general;
 const imageSku=prices.quotes.find(q=>q.print.card.id===p.print.card.id&&q.variant===copy?.id&&q.price.source==='TCGplayer')?.price.productId;
 return <>
 <section className="detail-grid"><div className="visual-panel"><CardImage card={card} lang={p.print.lang} savedProduct={imageSku} showNote preview/></div><div className="panel detail-panel"><div className="detail-heading"><span className="tag">{p.ref.meta.name}</span><h1>{p.ref.name} <span className="collector-number">{p.ref.number}</span></h1>{p.ref.englishName!==p.ref.name&&<p>{p.ref.englishName}</p>}<p>{p.ref.rarity||'Rareza no registrada'}</p><span className="micro">Artista: {card.illustrator||'Sin datos'}</span></div>
 <dl className="card-facts"><div><dt>Edición</dt><dd>{p.ref.meta.code||'Sin código'}</dd></div><div><dt>Era</dt><dd>{p.ref.meta.era||'No registrada'}</dd></div>{p.raw.regulationMark&&<div><dt>Regulación</dt><dd>{p.raw.regulationMark}</dd></div>}{p.ref.date&&<div><dt>Lanzamiento</dt><dd>{p.ref.date}</dd></div>}{p.raw.hp&&<div><dt>PS</dt><dd>{p.raw.hp}</dd></div>}</dl>
 {copy&&<p className="micro">Impresión identificada: {copyLabel(copy)}</p>}
 {copies.length>1&&!ask&&<button className="text-button" onClick={()=>setAsk(true)}>Comprobar impresión de mi carta</button>}
 </div></section>
 {ask&&copies.length>1&&<section className="panel copy-confirm"><h2>¿Cuál es tu carta?</h2><p>Estas impresiones comparten número. Confirma la imagen para no confundir sus precios.</p><div className="copy-grid">{copies.map(v=><button className="copy-choice" key={v.id} aria-label={"Confirmar impresión "+copyLabel(v)} onClick={()=>{setCopy(v);setAsk(false)}}><CardImage card={{...card,image:copyImage(p,v)}} lang={p.print.lang} small/><strong>{copyLabel(v)}</strong>{copyTell(v)&&<small>{copyTell(v)}</small>}</button>)}</div><button className="text-button" onClick={()=>{setCopy(undefined);setAsk(false)}}>Continuar sin confirmar</button></section>}
 {<PricePanel quotes={prices.quotes} general={copy?general:undefined} option={option} rates={rates} fxLoading={fxLoading} marketLanguages={['es','en','ja']} partial={prices.partial} onAdd={onAdd} loading={loading} unconfirmed={!copy} nationalStatus={national?.message}/>}
 {config&&!ask&&<button className="secondary national-button" disabled={nationalLoading} onClick={async()=>{setNationalLoading(true);try{setNational(await queryNational(family.primary))}finally{setNationalLoading(false)}}}>{nationalLoading?'Consultando TCGmatch…':'Consultar mercado chileno · TCGmatch'}</button>}
 {!config&&!ask&&<p className="micro">TCGmatch en vivo requiere activar el conector seguro. Las capturas verificadas disponibles se muestran con su fecha.</p>}
 </>;
}
