import {type Quote,type Option} from './comparison';
import {marketLanguageLabel} from './market';
import {formatMoney,isAllowedPrice,type Currency} from './model';
import {toCLP,type Rates,fxSource} from './exchange';
export function CLPAmount({value,currency,rates,original=false}:{value:number;currency:Currency;rates:Rates;original?:boolean}){
 const clp=toCLP(value,currency,rates);
 return <>{clp===undefined?'—':formatMoney(clp,'CLP')}{original&&currency!=='CLP'&&<small className="original-price">{formatMoney(value,currency)} original</small>}</>;
}
export function RateNote({rates,loading=false}:{rates:Rates;loading?:boolean}){
 return <div className="rate-note"><strong>Tipo de cambio de referencia</strong><div>{(['USD'] as const).map(c=>{const rate=rates[c];return <span key={c}>1 {c} = {rate?'$'+new Intl.NumberFormat('es-CL',{minimumFractionDigits:2,maximumFractionDigits:2}).format(rate.rate):'—'}{rate&&<small>{rate.date}{rate.cached?' · respaldo':''}</small>}</span>})}</div><p>{loading?'Consultando tipo de cambio…':'Fuente: '+fxSource+'. Conversión estimada, redondeada al peso; no es un precio del mercado chileno.'}</p></div>;
}
export default function PricePanel({quotes,general,rates,fxLoading,option,onAdd,marketLanguages,partial=false,loading=false,unconfirmed=false,nationalStatus}:{quotes:Quote[];general?:Quote;rates:Rates;fxLoading:boolean;option?:Option;onAdd:(q:Quote)=>void;marketLanguages:string[];partial?:boolean;loading?:boolean;unconfirmed?:boolean;nationalStatus?:string}){
 const find=(language:string)=>language==='es'?quotes.find(x=>['es','es-mx'].includes(x.price.language)&&x.price.source==='TCGmatch')||quotes.find(x=>x.price.language==='es-mx')||quotes.find(x=>x.price.language==='es'):quotes.find(x=>x.price.language===language);
 const money=(v:number|undefined,c:Currency)=>typeof v!=='number'||!Number.isFinite(v)||v<=0?'—':<CLPAmount value={v} currency={c} rates={rates}/>;
 const sourceDate=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)?v.split('-').reverse().join('-'):new Date(v).toLocaleDateString('es-CL',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'});
 function row(label:string,q?:Quote,isGeneral=false){
  if(!q)return <tr key={label}><th scope="row">{label}</th><td>—</td><td className="market-value"><small className="price-unavailable">{loading?'Consultando…':unconfirmed?'Impresión sin confirmar':partial?'Fuente no disponible':general?'Sin precio por idioma':'Sin precio disponible'}</small></td><td>—</td></tr>;
  const p=q.price,clp=toCLP(p.value,p.currency,rates);
  return <tr key={label} className={isGeneral?'general-reference-row':undefined}><th scope="row"><span>{label}</span><small className="quote-source">{p.source}{p.id.startsWith('corpus:')?' · vía CardCorpus':p.id.startsWith('tcgcsv:')?' · vía TCGCSV':''}{p.language==='es-mx'?' · Latinoamérica':''}</small>{isGeneral&&<small className="scope-note">Sin desglose por idioma</small>}{p.scope==='card'&&<small className="scope-note">Referencia de carta · acabado no desglosado</small>}<small className="quote-date">{q.print.card.collectorNumber||q.print.card.id}<br/>{sourceDate(p.date)}</small><a className="quote-link" href={p.url} target="_blank" rel="noreferrer">Ver fuente</a></th><td>{money(p.low,p.currency)}</td><td className="market-value">{clp===undefined?<small className="price-unavailable">Conversión no disponible</small>:<span>{money(p.value,p.currency)}</span>}{p.currency==='USD'&&isGeneral&&<small className="original-price">{formatMoney(p.value,p.currency)}</small>}{isAllowedPrice(p)&&<button type="button" className="quote-add" disabled={clp===undefined||unconfirmed} onClick={()=>onAdd(q)} aria-label={'Agregar al carrito · '+label+' · '+p.source}>Agregar</button>}</td><td>{money(p.high,p.currency)}</td></tr>
 }
 return <section className="panel prices price-panel"><div className="price-heading"><div><h2>Precio de mercado</h2><p>TCGmatch · TCGplayer como respaldo</p></div><span className="currency-label">CLP</span></div>
 {nationalStatus&&<p className="micro">{nationalStatus}</p>}
 <div className="price-table-wrap"><table className="price-table comparison-table"><thead><tr><th scope="col">Idioma / referencia</th><th scope="col">Mín.</th><th scope="col">Mercado</th><th scope="col">Máx.</th></tr></thead><tbody>{marketLanguages.map(language=>row(marketLanguageLabel(language),find(language)))}{general&&row('Mercado general',general,true)}</tbody></table></div>
 {option&&!loading&&!quotes.length&&!general&&<p className="notice" role="status">Sin precio disponible en las fuentes consultadas.</p>}
 {option&&partial&&<p className="micro">Consulta incompleta: una fuente no respondió. Los valores disponibles conservan su fecha; intenta nuevamente más tarde.</p>}
 {general&&<p className="micro price-explain">Puedes agregar el mercado general como referencia de valor al carrito. No certifica el idioma ni un acabado que la fuente no desglose.</p>}
 {quotes.some(q=>q.price.scope==='card')&&<p className="micro price-explain">Las referencias de carta no certifican un acabado específico.</p>}
 {(general?.price.currency==='USD'||quotes.some(q=>q.price.currency==='USD'))&&<RateNote rates={rates} loading={fxLoading}/>}
 {(general?.price.source==='TCGmatch'||quotes.some(q=>q.price.source==='TCGmatch'))&&<p className="micro">TCGmatch: consulta oficial o captura fechada según la referencia indicada.</p>}
 </section>
}
