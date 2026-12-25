// Market helpers. The legacy filename preserves the GitHub update path.
import type {Card,Lang,Price} from './model';
export function tcgMatchLink(card:Card,lang:Lang):{url:string;exact:boolean}{
 if(lang!=='ja'&&card.id==='sv06-082')return {url:'https://tcgmatch.cl/producto/696dd34be23665682487953c',exact:true};
 if(lang!=='ja'&&card.id==='30th-064')return {url:'https://tcgmatch.cl/producto/catalogo/332261',exact:true};
 return {url:'https://tcgmatch.cl/cartas',exact:false};
}
export function manualMatchPrice(card:Card,lang:Lang,variant:string,value:number,date:string,confirmed:boolean,low?:number,high?:number):Price|undefined{
 if(!confirmed||!Number.isFinite(value)||value<=0||!Number.isInteger(value)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date)))return undefined;
 if(low!==undefined&&(!Number.isSafeInteger(low)||low<=0||low>value)||high!==undefined&&(!Number.isSafeInteger(high)||high<value))return undefined;
 return {id:'tcgmatch-manual',low,high,currency:'CLP',value,source:'TCGmatch · ingreso manual',url:tcgMatchLink(card,lang).url,date,language:lang,label:'Valor ingresado por el usuario tras consultar TCGmatch · no verificado automáticamente',variant};
}
