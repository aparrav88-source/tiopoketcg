import {useState} from 'react';
import {languages,variantLabel,type Card,type Lang,type Price} from './model';
import {tcgMatchLink,manualMatchPrice} from './japanese';
export default function MatchPanel({card,lang,variant,onReference}:{card:Card;lang:Lang;variant:string;onReference:(price:Price)=>void}){
 const [amount,setAmount]=useState(''),[date,setDate]=useState(()=>new Date().toISOString().slice(0,10)),[confirmed,setConfirmed]=useState(false),[status,setStatus]=useState('');
 const link=tcgMatchLink(card,lang);
 const price=manualMatchPrice(card,lang,variant,Number(amount),date,confirmed);
 return <section className="panel japanese-panel">
  <div className="price-heading"><div><h2>Consultar en TCGmatch</h2><p>{card.name} · {card.set.id} {card.localId}/{card.set.cardCount?.official||'—'}</p></div><span className="currency-label">CLP</span></div>
  <div className="jp-options"><a className="secondary jp-link" href={link.url} target="_blank" rel="noreferrer">{link.exact?'Ver carta en TCGmatch':'Buscar carta en TCGmatch'}</a><p className="micro">{link.exact?'Se abre una ficha de la misma edición y numeración.':'Se abre el catálogo; busca por nombre y número.'} No existe una integración de precios automática verificada.</p></div>
  <details className="jp-manual"><summary>Registrar un precio consultado</summary><form onSubmit={e=>{e.preventDefault();if(price){onReference(price);setStatus('Referencia agregada a la tabla de precios.')}}}>
  <p className="micro">Ingresa únicamente el valor que hayas comprobado para {languages[lang]} · {variantLabel(card,variant)}. Si no existe esa impresión, déjalo sin información.</p>
  <label htmlFor="match-amount">Precio observado en pesos chilenos</label><input className="jp-date" id="match-amount" type="number" min="1" step="1" value={amount} onChange={e=>{setAmount(e.target.value);setConfirmed(false)}} required/>
  <label htmlFor="match-date">Fecha de consulta</label><input className="jp-date" id="match-date" type="date" value={date} onChange={e=>{setDate(e.target.value);setConfirmed(false)}} required/>
  <label className="checkbox-label"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Confirmo edición, número, idioma y variante en TCGmatch.</label>
  <button className="primary add-reference" disabled={!price}>Incorporar referencia</button>
  {status&&<p role="status" className="micro">{status}</p>}
  </form></details>
 </section>
}
