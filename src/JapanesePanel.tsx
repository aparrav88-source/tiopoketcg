import {useState} from 'react';
import {languages,type Price} from './model';
import {tcgMatchLink,manualMatchPrice} from './japanese';
import {memberKey,type Member} from './comparison';
export default function MatchPanel({members,onReference}:{members:Member[];onReference:(m:Member,price:Price)=>void}){
 const [key,setKey]=useState(memberKey(members[0])),[amount,setAmount]=useState(''),[low,setLow]=useState(''),[high,setHigh]=useState(''),[date,setDate]=useState(()=>new Date().toLocaleDateString('sv-SE')),[confirmed,setConfirmed]=useState(false),[status,setStatus]=useState('');
 const m=members.find(x=>memberKey(x)===key)||members[0];const {card,lang}=m.print;
 const link=tcgMatchLink(card,lang);
 const price=manualMatchPrice(card,lang,m.variant,Number(amount),date,confirmed,low?Number(low):undefined,high?Number(high):undefined);
 const reset=()=>{setConfirmed(false);setStatus('')};
 return <details className="jp-manual"><summary>Registrar referencia de TCGmatch (opcional)</summary>
 <form onSubmit={e=>{e.preventDefault();if(price){onReference(m,price);setStatus('Referencia guardada en la tabla de precios.');setConfirmed(false)}}}>
 <p className="micro">TCGmatch no tiene una integración automática verificada. Consulta su ficha y registra únicamente los valores comprobados para esta variante.</p>
 <label htmlFor="match-print">Idioma de la referencia</label><select id="match-print" className="jp-date" value={key} onChange={e=>{setKey(e.target.value);setAmount('');setLow('');setHigh('');reset()}}>{members.map(x=><option value={memberKey(x)} key={memberKey(x)}>{languages[x.print.lang]} · {x.print.card.id}</option>)}</select>
 <a className="secondary jp-link" href={link.url} target="_blank" rel="noreferrer">{link.exact?'Ver carta en TCGmatch':'Buscar carta en TCGmatch'}</a>
 <div className="manual-values"><div><label htmlFor="match-low">Mín. (CLP, opcional)</label><input className="jp-date" id="match-low" type="number" min="1" step="1" value={low} onChange={e=>{setLow(e.target.value);reset()}}/></div><div><label htmlFor="match-amount">Mercado (CLP)</label><input className="jp-date" id="match-amount" type="number" min="1" step="1" value={amount} onChange={e=>{setAmount(e.target.value);reset()}} required/></div><div><label htmlFor="match-high">Máx. (CLP, opcional)</label><input className="jp-date" id="match-high" type="number" min="1" step="1" value={high} onChange={e=>{setHigh(e.target.value);reset()}}/></div></div>
 <label htmlFor="match-date">Fecha de consulta</label><input className="jp-date" id="match-date" type="date" value={date} onChange={e=>{setDate(e.target.value);reset()}} required/>
 <label className="checkbox-label"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Confirmo edición, número, idioma y variante en TCGmatch.</label>
 <button className="primary add-reference" disabled={!price}>Incorporar referencia</button>{status&&<p role="status" className="micro">{status}</p>}
 </form></details>
}
