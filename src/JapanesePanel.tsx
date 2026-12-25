import {useEffect,useRef,useState} from 'react';
import {formatMoney,type Card,type Price} from './model';
import {CLPAmount} from './PricePanel';
import {type Rates} from './exchange';
import {cardMochiPlans,fetchJapaneseVersions,cardMochiPrice,manualJapanesePrice,priceChartingLink,type JapaneseVersion} from './japanese';
export default function JapanesePanel({card,variant,rates,apiKey,setApiKey,onReference}:{card:Card;variant:string;rates:Rates;apiKey:string;setApiKey:(v:string)=>void;onReference:(p:Price)=>void}){
 const [versions,setVersions]=useState<JapaneseVersion[]>([]),[selected,setSelected]=useState(''),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[manual,setManual]=useState(false),[amount,setAmount]=useState(''),[currency,setCurrency]=useState<'USD'|'JPY'>('USD'),[date,setDate]=useState(()=>new Date().toISOString().slice(0,10));
 const request=useRef<AbortController|null>(null);
 useEffect(()=>()=>request.current?.abort(),[]);
 useEffect(()=>{setConfirmed(false);setSelected('');setVersions([]);setStatus('');setBusy(false);request.current?.abort()},[card.id,variant]);
 async function lookup(){
  request.current?.abort();const ctrl=new AbortController();request.current=ctrl;
  setBusy(true);setStatus('Consultando versiones japonesas…');setVersions([]);setSelected('');setConfirmed(false);
  try{const v=await fetchJapaneseVersions(card,apiKey,ctrl.signal);if(!ctrl.signal.aborted){setVersions(v);setStatus(v.length?'Elige la versión exacta de tu carta.':'No hay un precio japonés para esta edición y numeración en la respuesta.');}}
  catch(e){if(!ctrl.signal.aborted)setStatus(e instanceof Error?e.message:'No se pudo consultar el proveedor.')}
  finally{if(!ctrl.signal.aborted)setBusy(false)}
 }
 const chosen=versions.find(v=>v.id===selected);
 return <section className="panel japanese-panel"><div className="price-heading"><div><h2>Valor de la impresión japonesa</h2><p>{card.set.id} · {card.localId}/{card.set.cardCount?.official||'—'}</p></div><span className="currency-label">JP</span></div>
 <div className="jp-options"><a className="secondary jp-link" href={priceChartingLink(card)} target="_blank" rel="noreferrer">Consultar en PriceCharting ↗</a><p className="micro">Abre la ficha o búsqueda externa; sus precios no se descargan automáticamente.</p></div>
 <div className="jp-provider"><h3>Consulta de precios en Japón</h3><p className="micro"><a href={cardMochiPlans} target="_blank" rel="noreferrer">Obtener una clave gratuita de CardMochi</a> · uso no comercial. La clave queda solo en memoria durante esta sesión y se envía únicamente a CardMochi.</p><label htmlFor="jp-key">Clave personal</label><div className="search-input jp-key"><input id="jp-key" type="password" autoComplete="off" value={apiKey} onChange={e=>setApiKey(e.target.value)} placeholder="Clave API personal"/><button className="primary" disabled={busy||!apiKey.trim()} onClick={()=>void lookup()}>{busy?'Consultando…':'Consultar'}</button></div>
 {status&&<p role="status" className="micro">{status}</p>}
 {versions.length>0&&<div className="jp-versions">{versions.map(v=><label key={v.id} className="jp-version"><input type="radio" name="jp-version" checked={selected===v.id} onChange={()=>{setSelected(v.id);setConfirmed(false)}}/><span><strong>{v.label}</strong><small>{v.name} · {v.id} · {v.date}</small></span><span><strong><CLPAmount value={v.value} currency="JPY" rates={rates}/></strong><small>{formatMoney(v.value,'JPY')}{v.approx?' aprox.':''}</small></span></label>)}
 <a href="https://cardmochi.com" target="_blank" rel="noreferrer" className="micro">Prices from CardMochi</a>
 {chosen&&<><label className="checkbox-label"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Confirmo que esta versión corresponde a la carta y variante seleccionadas.</label><button className="primary add-reference" disabled={!confirmed} onClick={()=>{onReference(cardMochiPrice(chosen,variant));setStatus('Referencia japonesa incorporada a la tabla de precios.')}}>Usar referencia japonesa</button></>}</div>}
 </div>
 <details className="jp-manual" open={manual} onToggle={e=>setManual(e.currentTarget.open)}><summary>Ingresar un valor personal manualmente</summary><p className="micro">Puedes consultar la carta en la fuente externa e ingresar tu propia referencia. No se publica ni se verifica automáticamente.</p><form onSubmit={e=>{e.preventDefault();const p=manualJapanesePrice(Number(amount.replace(',','.')),currency,date,variant);if(p){onReference(p);setStatus('Referencia personal incorporada.');setManual(false)}}}><label htmlFor="jp-amount">Valor sin graduar</label><div className="search-input"><select aria-label="Moneda original" value={currency} onChange={e=>setCurrency(e.target.value as 'USD'|'JPY')}><option value="USD">USD</option><option value="JPY">JPY</option></select><input id="jp-amount" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Ej. 1,99" required/></div><label htmlFor="jp-date">Fecha de consulta</label><input className="jp-date" id="jp-date" type="date" value={date} onChange={e=>setDate(e.target.value)} required/><button className="primary add-reference" disabled={!manualJapanesePrice(Number(amount.replace(',','.')),currency,date,variant)}>Usar valor personal</button></form></details>
 </section>
}
