/* Study notes for the imported questions: content/imported-explain-d<N>.json (English) and content/es/imported-explain-d<N>.json (Spanish, hash-checked).
   English shape: { "<id>": { "studySummary": "...", "choiceWhy": { "A": "..." } } }
   Spanish shape: { "<id>": { "studySummary": { "es": "...", "src": "<12 hex of sha256(English)>" }, "choiceWhy.A": { "es": "...", "src": "..." } } }
   content/imported.json is never changed. These files only add notes next to it. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {sha12,protectedNames,numbers,termRe} from './lesson-es.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const DOMAINS=[1,2,3,4,5];
export const explainFile=d=>path.join(root,'content','imported-explain-d'+d+'.json');
export const explainEsFile=d=>path.join(root,'content','es','imported-explain-d'+d+'.json');
const readJson=f=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;
export const readExplain=d=>readJson(explainFile(d));
export const readExplainEs=d=>readJson(explainEsFile(d));
const BAD=/[;–—]/;
const EN_OK='Correct. ',EN_NO='Incorrect. ',ES_OK='Correcta. ',ES_NO='Incorrecta. ';
const isObject=x=>x&&typeof x==='object'&&!Array.isArray(x);
/* Every English string of an entry as [path, text] pairs. */
export const entryPaths=entry=>[['studySummary',entry.studySummary],...Object.entries(entry.choiceWhy||{}).map(([letter,text])=>['choiceWhy.'+letter,text])];
export function validateExplain(domain,en,questions,review){
 const errors=[];
 if(!isObject(en))return ['domain '+domain+': file must be an object keyed by question id'];
 const byId=new Map(questions.filter(q=>q.domain===domain).map(q=>[q.id,q]));
 for(const [id,q] of byId)if(review[id]?.examRelevance!=='retired'&&!en[id])errors.push(id+': active question has no study note');
 for(const [id,entry] of Object.entries(en)){
  const q=byId.get(id);
  if(!q){errors.push(id+': not an imported question of domain '+domain);continue;}
  if(typeof entry.studySummary!=='string'||entry.studySummary.length<20)errors.push(id+': studySummary missing or shorter than 20 characters');
  const letters=q.choices.map(c=>c.letter).slice().sort().join(),have=Object.keys(entry.choiceWhy||{}).sort().join();
  if(letters!==have){errors.push(id+': choiceWhy letters '+have+' do not match choices '+letters);continue;}
  for(const [p,text] of entryPaths(entry)){
   if(typeof text!=='string'||text.length<20){errors.push(id+':'+p+': shorter than 20 characters');continue;}
   if(BAD.test(text))errors.push(id+':'+p+': contains a semicolon or a long dash');
   if(p.startsWith('choiceWhy.')){
    const right=(review[id]?.reviewedAnswer||q.answer).includes(p.slice(10)),want=right?EN_OK:EN_NO;
    if(!text.startsWith(want))errors.push(id+':'+p+': must start with "'+want+'"');
   }
  }
 }
 return errors;
}
export function validateExplainEs(domain,es,en,names=protectedNames()){
 const errors=[];
 if(!isObject(es))return ['domain '+domain+': Spanish file must be an object keyed by question id'];
 for(const [id,entries] of Object.entries(es)){
  const entry=en?.[id];
  if(!entry){errors.push(id+': no English study note');continue;}
  const english=new Map(entryPaths(entry));
  for(const [p,x] of Object.entries(entries||{})){
   const where=id+':'+p;
   if(!english.has(p)){errors.push(where+': path does not exist in the English note');continue;}
   const text=english.get(p);
   if(!x||typeof x.es!=='string'||!x.es.trim()){errors.push(where+': empty Spanish');continue;}
   if(x.src!==sha12(text)){errors.push(where+': stale translation');continue;}
   if(BAD.test(x.es))errors.push(where+': contains a semicolon or a long dash');
   for(const t of names)if(termRe(t).test(text)&&!termRe(t).test(x.es))errors.push(where+': protected name "'+t+'" missing in Spanish');
   if(numbers(text)!==numbers(x.es))errors.push(where+': numbers differ');
   if(p.startsWith('choiceWhy.')){
    const want=text.startsWith(EN_OK)?ES_OK:ES_NO;
    if(!x.es.startsWith(want))errors.push(where+': must start with "'+want+'"');
   }
  }
  for(const p of english.keys())if(!entries?.[p])errors.push(id+':'+p+': missing Spanish');
 }
 for(const id of Object.keys(en||{}))if(!es[id])errors.push(id+': missing Spanish study note');
 return errors;
}
/* Plain Spanish ({ id: { studySummary, choiceWhy:{A} } }) to the hash-stamped overlay shape. */
export function toEsOverlay(plain,en){
 const out={};
 for(const id of Object.keys(en)){
  const entry=en[id],es=plain[id];
  if(!es)continue;
  const o={},source=new Map(entryPaths(entry));
  o.studySummary={es:es.studySummary,src:sha12(source.get('studySummary'))};
  for(const letter of Object.keys(entry.choiceWhy))o['choiceWhy.'+letter]={es:es.choiceWhy[letter],src:sha12(source.get('choiceWhy.'+letter))};
  out[id]=o;
 }
 return out;
}
