/** Join every TCGdex English card to the complete TCGplayer export by
 * edition, printed number and matching English name. Reject ambiguity.
 * Builds a small lookup keyed by language-independent western card ID. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {editionCompatible,identityBucket,normalizedCardName,numericIdentity} from '../src/identity.ts';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=path.join(root,'public/data'),out=path.join(data,'identity');
const read=async f=>JSON.parse(await fs.readFile(f,'utf8'));
const save=async(f,o)=>{await fs.mkdir(path.dirname(f),{recursive:true});await fs.writeFile(f+'.tmp',JSON.stringify(o));await fs.rename(f+'.tmp',f)};
export function buildIdentities(cards,sets,rows){
 const setsById=new Map(sets.map(s=>[s.id,s]));
 const groups=new Map();for(const r of rows){if(!groups.has(r.groupId))groups.set(r.groupId,{meta:r,rows:[]});groups.get(r.groupId).rows.push(r)}
 const setGroups=new Map();for(const s of sets){const matches=[...groups.values()].filter(g=>editionCompatible(s,g.meta));if(matches.length===1)setGroups.set(s.id,matches[0])}
 const entries={},unmatched={edition:0,number:0,name:0,ambiguous:0};
 for(const c of cards){
  if(typeof c.id!=='string'||typeof c.localId!=='string'||typeof c.name!=='string'||!c.id.endsWith('-'+c.localId))continue;
  const sid=c.id.slice(0,-c.localId.length-1),set=setsById.get(sid),group=setGroups.get(sid);
  if(!set||!group){unmatched.edition++;continue}
  const count=set.cardCount?.official;
  const numberMatches=group.rows.filter(r=>{const [n,d]=r.number.split('/');return numericIdentity(n,c.localId)&&(!d||Number.isInteger(count)&&numericIdentity(d,String(count)))});
  if(!numberMatches.length){unmatched.number++;continue}
  const names=numberMatches.filter(r=>normalizedCardName(r.name,r.number)===normalizedCardName(c.name));
  if(names.length!==1){unmatched[names.length?'ambiguous':'name']++;continue}
  const r=names[0];entries[c.id]={cardId:c.id,setId:sid,localId:c.localId,official:count,name:c.name,productId:r.id,groupId:r.groupId,number:r.number,printings:r.values.map(v=>v.printing)};
 }
 const byProduct=new Map();
 for(const [id,r] of Object.entries(entries)){const list=byProduct.get(r.productId)||[];list.push(id);byProduct.set(r.productId,list)}
 for(const ids of byProduct.values())if(ids.length>1)for(const id of ids){delete entries[id];unmatched.ambiguous++}
 return {entries,unmatched,matchedSets:setGroups.size};
}
async function get(kind){const r=await fetch('https://api.tcgdex.net/v2/en/'+kind,{headers:{'User-Agent':'tiopoketcg/0.1.10'},signal:AbortSignal.timeout(35000)});if(!r.ok)throw Error('TCGdex HTTP '+r.status);return r.json()}
async function main(){
 const [cards,sets]=process.env.TCG_IDENTITY_FIXTURES?await Promise.all([read(path.join(process.env.TCG_IDENTITY_FIXTURES,'cards-en.json')),read(path.join(process.env.TCG_IDENTITY_FIXTURES,'all-sets-en.json'))]):await Promise.all([get('cards'),get('sets')]);
 if(!Array.isArray(cards)||cards.length<15000||!Array.isArray(sets)||sets.length<100)throw Error('Incomplete TCGdex catalog; retaining previous index');
 const rows=[];for(let i=0;i<32;i++){const b=await read(path.join(data,'tcgplayer',i+'.json'));if(b.schema!==1||!b.rows)throw Error('Invalid price export');rows.push(...Object.values(b.rows))}
 const {entries,unmatched,matchedSets}=buildIdentities(cards,sets,rows);
 if(Object.keys(entries).length<10000)throw Error('Identity index too small; retaining previous index');
 const buckets=Array.from({length:12},()=>({schema:1,entries:{}}));
 for(const [id,r] of Object.entries(entries))buckets[identityBucket(id)].entries[id]=r;
 for(let b=0;b<12;b++)await save(path.join(out,b+'.json'),buckets[b]);
 const summary={schema:1,catalogCards:cards.length,catalogSets:sets.length,matchedSets,matchedCards:Object.keys(entries).length,unmatched,generatedAt:new Date().toISOString()};
 await save(path.join(out,'coverage.json'),summary);console.log(summary);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1});
