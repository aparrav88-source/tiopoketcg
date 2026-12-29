import {normNumber,type Brief,type SetInfo,type Result} from './model.ts';
type PrintedIdentity={number:string;productId:number;catalogId:number;setCode:string;name:string;localId:string;setId:string};
export const printedNumbers:Record<string,PrintedIdentity> = {
  "cel25cc-CC001": {
    "number": "2/102",
    "productId": 250319,
    "catalogId": 35898,
    "setCode": "CCC",
    "name": "Blastoise",
    "localId": "CC001",
    "setId": "cel25cc"
  },
  "cel25cc-CC002": {
    "number": "4/102",
    "productId": 250320,
    "catalogId": 35899,
    "setCode": "CCC",
    "name": "Charizard",
    "localId": "CC002",
    "setId": "cel25cc"
  },
  "cel25cc-CC003": {
    "number": "15/102",
    "productId": 250321,
    "catalogId": 35900,
    "setCode": "CCC",
    "name": "Venusaur",
    "localId": "CC003",
    "setId": "cel25cc"
  },
  "cel25cc-CC004": {
    "number": "73/102",
    "productId": 250322,
    "catalogId": 35901,
    "setCode": "CCC",
    "name": "Imposter Professor Oak",
    "localId": "CC004",
    "setId": "cel25cc"
  },
  "cel25cc-CC005": {
    "number": "8/82",
    "productId": 250294,
    "catalogId": 35897,
    "setCode": "CCC",
    "name": "Dark Gyarados",
    "localId": "CC005",
    "setId": "cel25cc"
  },
  "cel25cc-CC006": {
    "number": "15/82",
    "productId": 250323,
    "catalogId": 35902,
    "setCode": "CCC",
    "name": "Here Comes Team Rocket!",
    "localId": "CC006",
    "setId": "cel25cc"
  },
  "cel25cc-CC007": {
    "number": "15/132",
    "productId": 250324,
    "catalogId": 35903,
    "setCode": "CCC",
    "name": "Rocket's Zapdos",
    "localId": "CC007",
    "setId": "cel25cc"
  },
  "cel25cc-CC008": {
    "number": "24/53",
    "productId": 250325,
    "catalogId": 35904,
    "setCode": "CCC",
    "name": "_____'s Pikachu",
    "localId": "CC008",
    "setId": "cel25cc"
  },
  "cel25cc-CC009": {
    "number": "20/111",
    "productId": 250326,
    "catalogId": 35905,
    "setCode": "CCC",
    "name": "Cleffa",
    "localId": "CC009",
    "setId": "cel25cc"
  },
  "cel25cc-CC010": {
    "number": "66/64",
    "productId": 250327,
    "catalogId": 35906,
    "setCode": "CCC",
    "name": "Shining Magikarp",
    "localId": "CC010",
    "setId": "cel25cc"
  },
  "cel25cc-CC011": {
    "number": "9/95",
    "productId": 250328,
    "catalogId": 35907,
    "setCode": "CCC",
    "name": "Team Magma's Groudon",
    "localId": "CC011",
    "setId": "cel25cc"
  },
  "cel25cc-CC012": {
    "number": "86/109",
    "productId": 250329,
    "catalogId": 35908,
    "setCode": "CCC",
    "name": "Rocket's Admin.",
    "localId": "CC012",
    "setId": "cel25cc"
  },
  "cel25cc-CC013": {
    "number": "88/92",
    "productId": 250330,
    "catalogId": 35909,
    "setCode": "CCC",
    "name": "Mew ex",
    "localId": "CC013",
    "setId": "cel25cc"
  },
  "cel25cc-CC014": {
    "number": "93/101",
    "productId": 250331,
    "catalogId": 35910,
    "setCode": "CCC",
    "name": "Gardevoir ex",
    "localId": "CC014",
    "setId": "cel25cc"
  },
  "cel25cc-CC015": {
    "number": "17/17",
    "productId": 250332,
    "catalogId": 35911,
    "setCode": "CCC",
    "name": "Umbreon ☆",
    "localId": "CC015",
    "setId": "cel25cc"
  },
  "cel25cc-CC016": {
    "number": "15/106",
    "productId": 250333,
    "catalogId": 35912,
    "setCode": "CCC",
    "name": "Claydol",
    "localId": "CC016",
    "setId": "cel25cc"
  },
  "cel25cc-CC017": {
    "number": "109/111",
    "productId": 250334,
    "catalogId": 35913,
    "setCode": "CCC",
    "name": "Luxray GL LV.X",
    "localId": "CC017",
    "setId": "cel25cc"
  },
  "cel25cc-CC018": {
    "number": "145/147",
    "productId": 250335,
    "catalogId": 35914,
    "setCode": "CCC",
    "name": "Garchomp C LV.X",
    "localId": "CC018",
    "setId": "cel25cc"
  },
  "cel25cc-CC019": {
    "number": "107/123",
    "productId": 250336,
    "catalogId": 35915,
    "setCode": "CCC",
    "name": "Donphan",
    "localId": "CC019",
    "setId": "cel25cc"
  },
  "cel25cc-CC020": {
    "number": "113/114",
    "productId": 250337,
    "catalogId": 35916,
    "setCode": "CCC",
    "name": "Reshiram",
    "localId": "CC020",
    "setId": "cel25cc"
  },
  "cel25cc-CC021": {
    "number": "114/114",
    "productId": 250338,
    "catalogId": 35917,
    "setCode": "CCC",
    "name": "Zekrom",
    "localId": "CC021",
    "setId": "cel25cc"
  },
  "cel25cc-CC022": {
    "number": "54/99",
    "productId": 250339,
    "catalogId": 35918,
    "setCode": "CCC",
    "name": "Mewtwo EX",
    "localId": "CC022",
    "setId": "cel25cc"
  },
  "cel25cc-CC023": {
    "number": "97/146",
    "productId": 250340,
    "catalogId": 35919,
    "setCode": "CCC",
    "name": "Xerneas EX",
    "localId": "CC023",
    "setId": "cel25cc"
  },
  "cel25cc-CC024": {
    "number": "76/108",
    "productId": 250341,
    "catalogId": 35920,
    "setCode": "CCC",
    "name": "M Rayquaza EX",
    "localId": "CC024",
    "setId": "cel25cc"
  },
  "cel25cc-CC025": {
    "number": "60/145",
    "productId": 250342,
    "catalogId": 35921,
    "setCode": "CCC",
    "name": "Tapu Lele GX",
    "localId": "CC025",
    "setId": "cel25cc"
  }
};
// A printed number is not the number of cards in a reprint collection.
export function collectorCode(card:Pick<Brief,'id'|'localId'|'collectorNumber'>&{set?:SetInfo}){
 if(card.collectorNumber)return card.collectorNumber;
 const entry=printedNumbers[card.id];
 return entry?.number||card.localId+(card.set?.cardCount?.official?'/'+card.set.cardCount.official:'');
}
export function matchesCollector(card:Pick<Brief,'id'|'localId'>&{set?:SetInfo},number?:string,total?:string){
 if(!number)return !total;
 const printed=printedNumbers[card.id]?.number;
 const [n,d]=printed?printed.split('/'):[card.localId,card.set?.cardCount?.official?.toString()];
 // An internal catalogue ID can be searched too, without pretending it is printed.
 return (normNumber(n)===normNumber(number)||!total&&normNumber(card.localId)===normNumber(number))&&(!total||!!d&&normNumber(d)===normNumber(total));
}
export function printedSetMatches(setId:string,total:string){
 return Object.values(printedNumbers).some(x=>x.setId===setId&&normNumber(x.number.split('/')[1])===normNumber(total));
}
export function classicResults(number:string,total?:string):Result[]{
 return Object.entries(printedNumbers).filter(([id,x])=>matchesCollector({id,localId:x.localId},number,total)).map(([id,x])=>({id,name:x.name,localId:x.localId,lang:'en',set:{id:x.setId,name:'Celebrations: Classic Collection',cardCount:{official:25,total:25}}}));
}
