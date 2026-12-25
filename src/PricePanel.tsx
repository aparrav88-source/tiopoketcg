import {type Quote,type Option} from './comparison';
import MatchPanel from './JapanesePanel';
import type {Member} from './comparison';
import {formatMoney,languages,type Price,type Currency} from './model';
import {toCLP,type Rates,fxSource} from './exchange';
export function CLPAmount({value,currency,rates,original=false}:{value:number;currency:Currency;rates:Rates;original?:boolean}){
 const clp=toCLP(value,currency,rates);
 return <>{clp===undefined?'—':formatMoney(clp,'CLP')}{original&&currency!=='CLP'&&<small className="original-price">{formatMoney(value,currency)} original</small>}</>;
}
export function RateNote({rates,loading=false}:{rates:Rates;loading?:boolean}){
 return <div className="rate-note"><strong>Tipo de cambio de referencia</strong><div>{(['USD'] as const).map(c=>{const rate=rates[c];return <span key={c}>1 {c} = {rate?'$'+new Intl.NumberFormat('es-CL',{minimumFractionDigits:2,maximumFractionDigits:2}).format(rate.rate):'—'}{rate&&<small>{rate.date}{rate.cached?' · respaldo':''}</small>}</span>})}</div><p>{loading?'Consultando tipo de cambio…':'Fuente: '+fxSource+'. Conversión estimada, redondeada al peso; no es un precio del mercado chileno.'}</p></div>;
}
export default function PricePanel({quotes,rates,fxLoading,option,onAdd,onReference}:{quotes:Quote[];rates:Rates;fxLoading:boolean;option?:Option;onAdd:(q:Quote)=>void;onReference:(m:Member,p:Price)=>void}){
 const money=(v:number|undefined,c:Currency)=>typeof v!=='number'||!Number.isFinite(v)||v<=0?'—':<CLPAmount value={v} currency={c} rates={rates}/>;
 const groups=[{label:'Español',quotes:quotes.filter(q=>q.price.language==='es'||q.price.language==='es-mx')},{label:'Inglés',quotes:quotes.filter(q=>q.price.language==='en')},{label:'Japonés',quotes:quotes.filter(q=>q.price.language==='ja')}];
 const unknown=quotes.filter(q=>q.price.language==='unknown');
 function row(q:Quote,label:string,key:string){const p=q.price;return <tr key={key}><th scope="row"><span>{label}</span><small className="quote-source">{p.source==='TCGmatch · ingreso manual'?'TCGmatch · manual':'TCGplayer'}</small><small className="quote-date">{q.print.card.id}<br/>{p.date?.slice(0,10)||'Sin fecha'}</small><a className="quote-link" href={p.url} target="_blank" rel="noreferrer">Ver fuente</a></th><td>{money(p.low,p.currency)}</td><td className="market-value"><span>{money(p.value,p.currency)}</span><button type="button" className="quote-add" disabled={toCLP(p.value,p.currency,rates)===undefined} onClick={()=>onAdd(q)} aria-label={'Agregar al carrito · '+label+' · '+p.source}>Agregar</button></td><td>{money(p.high,p.currency)}</td></tr>}
 return <section className="panel prices price-panel"><div className="price-heading"><div><h2>Precios de mercado</h2><p>TCGplayer y TCGmatch · por idioma de impresión</p></div><span className="currency-label">CLP</span></div>
 {!option&&<p className="notice">Selecciona la variante para consultar sus precios.</p>}
 <div className="price-table-wrap"><table className="price-table comparison-table"><thead><tr><th scope="col">Idioma</th><th scope="col">Mín.</th><th scope="col">Mercado</th><th scope="col">Máx.</th></tr></thead><tbody>
 {groups.flatMap(g=>g.quotes.length?g.quotes.map((q,i)=>row(q,g.label==='Español'?languages[q.price.language as 'es'|'es-mx']:g.label,g.label+i)):[<tr key={g.label}><th scope="row">{g.label}</th><td>—</td><td className="market-value">—</td><td>—</td></tr>])}
 {unknown.map((q,i)=>row(q,'Idioma sin confirmar','unknown'+i))}
 </tbody></table></div>
 <p className="micro price-explain">— Sin datos verificables para esa variante o impresión. No se trasladan precios de un idioma a otro. TCGmatch solo muestra referencias registradas manualmente; TCGplayer se convierte a CLP.</p>
 {quotes.some(q=>q.price.currency==='USD')&&<RateNote rates={rates} loading={fxLoading}/>}
 {option&&<MatchPanel key={option.id} members={option.members} onReference={onReference}/>}
 </section>
}
