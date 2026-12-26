import {type Quote,type Option} from './comparison';
import {marketLanguageLabel} from './market';
import {formatMoney,type Currency} from './model';
import {toCLP,type Rates,fxSource} from './exchange';
export function CLPAmount({value,currency,rates,original=false}:{value:number;currency:Currency;rates:Rates;original?:boolean}){
 const clp=toCLP(value,currency,rates);
 return <>{clp===undefined?'—':formatMoney(clp,'CLP')}{original&&currency!=='CLP'&&<small className="original-price">{formatMoney(value,currency)} original</small>}</>;
}
export function RateNote({rates,loading=false}:{rates:Rates;loading?:boolean}){
 return <div className="rate-note"><strong>Tipo de cambio de referencia</strong><div>{(['USD'] as const).map(c=>{const rate=rates[c];return <span key={c}>1 {c} = {rate?'$'+new Intl.NumberFormat('es-CL',{minimumFractionDigits:2,maximumFractionDigits:2}).format(rate.rate):'—'}{rate&&<small>{rate.date}{rate.cached?' · respaldo':''}</small>}</span>})}</div><p>{loading?'Consultando tipo de cambio…':'Fuente: '+fxSource+'. Conversión estimada, redondeada al peso; no es un precio del mercado chileno.'}</p></div>;
}
export default function PricePanel({quotes,general,rates,fxLoading,option,onAdd,marketLanguages,matchAvailable}:{quotes:Quote[];general?:Quote;rates:Rates;fxLoading:boolean;option?:Option;onAdd:(q:Quote)=>void;marketLanguages:string[];matchAvailable:boolean}){
 const money=(v:number|undefined,c:Currency)=>typeof v!=='number'||!Number.isFinite(v)||v<=0?'—':<CLPAmount value={v} currency={c} rates={rates}/>;
 const sourceDate=(v:string)=>new Date(v).toLocaleDateString('es-CL',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'});
 function row(language:string){const label=marketLanguageLabel(language),q=quotes.find(x=>x.price.language===language);
  if(!q)return <tr key={language}><th scope="row">{label}</th><td>—</td><td className="market-value">—</td><td>—</td></tr>;
  const p=q.price;
  return <tr key={language}><th scope="row"><span>{label}</span><small className="quote-source">{p.source}</small>{p.scope==='card'&&<small className="scope-note">Referencia de carta · acabado no desglosado</small>}<small className="quote-date">{q.print.card.id}<br/>{sourceDate(p.date)}</small><a className="quote-link" href={p.url} target="_blank" rel="noreferrer">Ver fuente</a></th><td>{money(p.low,p.currency)}</td><td className="market-value"><span>{money(p.value,p.currency)}</span><button type="button" className="quote-add" disabled={toCLP(p.value,p.currency,rates)===undefined} onClick={()=>onAdd(q)} aria-label={'Agregar al carrito · '+label+' · '+p.source}>Agregar</button></td><td>{money(p.high,p.currency)}</td></tr>
 }
 return <section className="panel prices price-panel"><div className="price-heading"><div><h2>Precio de mercado</h2><p>TCGmatch · TCGplayer como respaldo</p></div><span className="currency-label">CLP</span></div>
 {!option&&<p className="notice">Selecciona la variante para consultar sus precios.</p>}
 <div className="price-table-wrap"><table className="price-table comparison-table"><thead><tr><th scope="col">Idioma</th><th scope="col">Mín.</th><th scope="col">Mercado</th><th scope="col">Máx.</th></tr></thead><tbody>{marketLanguages.map(row)}</tbody></table></div>
 <p className="micro price-explain">{!option?'Selecciona un acabado para ver las referencias disponibles.':general?'— Sin desglose verificable por idioma. Consulta la referencia general de la variante a continuación.':!matchAvailable?'No se encontró una ficha sincronizada de TCGmatch para esta carta. Puede tener precios en la plataforma; los guiones no indican que carezca de valor.':!quotes.length?'No hay un precio verificable para esta variante. No se transfieren valores de otros acabados.':'— Sin precio verificable para ese idioma y variante. Las referencias generales de TCGmatch no certifican el acabado.'}</p>
 {general&&<div className="general-price"><div><strong>Referencia general · {general.price.source}</strong><small>{general.price.label} · {sourceDate(general.price.date)}</small></div><dl><div><dt>Mín.</dt><dd>{money(general.price.low,general.price.currency)}</dd></div><div><dt>Mercado</dt><dd className="market-value"><CLPAmount value={general.price.value} currency={general.price.currency} rates={rates} original/></dd></div><div><dt>Máx.</dt><dd>{money(general.price.high,general.price.currency)}</dd></div></dl><p className="micro">La fuente no desglosa el valor por idioma. Es una referencia, no una cotización por idioma; no se suma al carrito.{general.price.scope==='card'?' El acabado tampoco está desglosado.':''}</p><a className="quote-link" href={general.price.url} target="_blank" rel="noreferrer">Ver fuente</a></div>}
 { (general?.price.currency==='USD'||quotes.some(q=>q.price.currency==='USD'))&&<RateNote rates={rates} loading={fxLoading}/>}
 {quotes.some(q=>q.price.source==='TCGmatch')&&<p className="micro">TCGmatch: última captura de la fuente indicada en cada fila; no es una lectura en tiempo real.</p>}
 </section>
}
