import {useState,useEffect} from 'react';
import {Plus} from 'lucide-react';
import {formatMoney,languages,type Price,type Lang,type Currency} from './model';
import {toCLP,type Rates,fxSource} from './exchange';
export function CLPAmount({value,currency,rates,original=false}:{value:number;currency:Currency;rates:Rates;original?:boolean}){
 const clp=toCLP(value,currency,rates);
 return <>{clp===undefined?'—':formatMoney(clp,'CLP')}{original&&currency!=='CLP'&&<small className="original-price">{formatMoney(value,currency)} original</small>}</>;
}
export function RateNote({rates,loading=false}:{rates:Rates;loading?:boolean}){
 return <div className="rate-note"><strong>Tipo de cambio de referencia</strong><div>{(['USD'] as const).map(c=>{const rate=rates[c];return <span key={c}>1 {c} = {rate?'$'+new Intl.NumberFormat('es-CL',{minimumFractionDigits:2,maximumFractionDigits:2}).format(rate.rate):'—'}{rate&&<small>{rate.date}{rate.cached?' · respaldo':''}</small>}</span>})}</div><p>{loading?'Consultando tipo de cambio…':'Fuente: '+fxSource+'. Conversión estimada, redondeada al peso; no es un precio del mercado chileno.'}</p></div>;
}
export default function PricePanel({prices,market,rates,fxLoading,lang,onAdd,variant}:{prices:Price[];market:'CLP'|'INT';rates:Rates;fxLoading:boolean;lang:Lang;onAdd:(price:Price)=>void;variant:string}){
 const [consent,setConsent]=useState(false),[chosen,setChosen]=useState('');
 useEffect(()=>{setConsent(false);setChosen('')},[market,lang,variant,prices.map(p=>p.id).join('|')]);
 const compatible=(p:Price)=>p.language==='unknown'||p.language===lang||(p.language==='es'&&lang==='es-mx');
 const choice=prices.find(p=>p.id===chosen&&compatible(p));
 const selected=choice||prices.find(compatible);
 const eligible=!!selected&&(selected.language!=='unknown'||consent)&&toCLP(selected.value,selected.currency,rates)!==undefined;
 const money=(v:number|undefined,c:Currency)=>v===undefined?'—':<CLPAmount value={v} currency={c} rates={rates}/>;
 const row=(label:string,low:React.ReactNode,marketValue:React.ReactNode,high:React.ReactNode,key:string)=> <tr key={key}><th scope="row">{label}</th><td>{low}</td><td className="market-value">{marketValue}</td><td>{high}</td></tr>;
 const unknown=prices.filter(p=>p.language==='unknown');
 const rows=(['es','en','ja'] as const).map(l=>{
  const p=prices.find(p=>p.language===l||(l==='es'&&p.language==='es-mx'));
  const label=l==='es'?'Español':languages[l];
  return p?row(label,money(p.low,p.currency),money(p.value,p.currency),money(p.high,p.currency),l):row(label,'—','—','—',l);
 });
 const shownUnknown=unknown;
 return <section className="panel prices price-panel"><div className="price-heading"><div><h2>{market==='INT'?'TCGplayer · precio de referencia':'TCGmatch · precio de referencia'}</h2><p>{market==='INT'?'Mercado internacional convertido a CLP':'Mercado chileno · registro manual'}</p></div><span className="currency-label">CLP</span></div>
 <div className="price-table-wrap"><table className="price-table"><thead><tr><th scope="col">Idioma</th><th scope="col">Mín.</th><th scope="col">Mercado</th><th scope="col">Máx.</th></tr></thead><tbody>{rows}{shownUnknown.map(p=>row(p.source.split(' · ')[0]+' · sin idioma',money(p.low,p.currency),money(p.value,p.currency),money(p.high,p.currency),p.id))}</tbody></table></div>
 <p className="micro price-explain">{market==='INT'?'Precios de TCGplayer vía TCGdex o respaldo diario TCGCSV. No siempre identifican el idioma; — significa que no hay datos.':'Los valores introducidos en esta sesión no se verifican ni actualizan automáticamente. Consulta la oferta y comprueba la variante.'}</p>
 {market==='INT'&&<RateNote rates={rates} loading={fxLoading}/>}

 {!prices.length&&<p className="empty-price">No hay un precio disponible de este proveedor para la carta o variante seleccionada.</p>}
 {prices.length>0&&<div className="price-sources"><h3>Selecciona una referencia para valorizar</h3>{prices.map(p=><div className={'price-source '+(selected?.id===p.id?'chosen':'')} key={p.id}><label className="price-source-choice"><input type="radio" name="price-reference" checked={selected?.id===p.id} disabled={!compatible(p)} onChange={()=>{setChosen(p.id);setConsent(false)}}/><span><strong>{p.source}</strong><small>{p.label}</small><small>Fecha de referencia: {p.date?.slice(0,10)||'No indicada'}</small></span></label><div className="source-amount"><strong><CLPAmount value={p.value} currency={p.currency} rates={rates} original/></strong>{p.url&&<a href={p.url} target="_blank" rel="noreferrer">Ver fuente</a>}</div></div>)}
 {selected?.language==='unknown'&&<label className="checkbox-label"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Acepto utilizar una referencia sin idioma confirmado.</label>}
 {!selected&&<p className="micro">Selecciona el idioma de tu carta para agregar una oferta compatible.</p>}
 <button className="primary add-reference" disabled={!eligible} onClick={()=>selected&&onAdd(selected)}><Plus size={18}/> Agregar al carrito {selected?' · ':''}{selected&&<CLPAmount value={selected.value} currency={selected.currency} rates={rates}/>}</button></div>}
 </section>
}
