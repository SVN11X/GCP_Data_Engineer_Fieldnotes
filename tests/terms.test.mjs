import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {compileTerms,splitByTerms,lessonTexts,newTermsByLesson,laterQuestionsByLesson} from '../src/app/terms.js';
const read=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'));
const glossary=read('content/glossary.json'),lessons=read('content/lessons.json'),route=read('content/route.json').parts.flatMap(p=>p.lessons),basics=read('content/basics.json'),authored=read('content/curated.json');
const inRoute=route.map(id=>lessons.find(l=>l.id===id));
const idOf=new Map(glossary.map(g=>[g.term,g.id])),basicsIds=basics.cards.flatMap(c=>c.terms).map(t=>idOf.get(t));

/* Units, literal values, code names and words from outside the course. They need no definition. */
const PLAIN=new Set(['GB','TB','KB','CPU','ID','IDs','URL','PM','GitHub','PDE','KafkaIO','GENERATE_EMBEDDING','ML.GENERATE_EMBEDDING','FORMAT_DATE','CURRENT_DATE','LEFT','INNER','RENAME','STRING','INT64','maximum_bytes_billed','order_id','order_date','item_type','event_time','order_total','parent_id','event_date','customer_id','ingestion_sequence','AfterWatermark','SQLX','ALREADY_EXISTS','YYYYMMDD','PDF']);
/* Acronyms, mixed case names and identifiers are the words a newcomer cannot guess. */
const TECHNICAL=/(?<![\p{L}\p{N}_`])(?:[A-Z][A-Za-z]*[A-Z][A-Za-z0-9]*|[A-Z]{2,}[A-Z0-9_]*|[a-z]+(?:_[a-z]+)+)(?![\p{L}\p{N}_])/gu;
const unexplained=(texts,entries)=>{
 const known=entries.map(g=>[g.term,g.meaning,...(g.match?.en||[])].join(' ')).join(' ').toLowerCase();
 return [...new Set(texts.flatMap(t=>[...t.matchAll(TECHNICAL)].map(m=>m[0])))].filter(w=>!PLAIN.has(w)&&!known.includes(w.toLowerCase()));
};

test('every technical word in a lesson is explained in the glossary',()=>{
 const missing=lessons.flatMap(l=>unexplained(lessonTexts(l),glossary).map(w=>w+' in '+l.id));
 assert.deepEqual(missing,[],'Add the word to content/glossary.json, with a match list, or explain why it is plain in this test');
});
test('every technical word in an original question is explained in the glossary',()=>{
 const missing=authored.flatMap(q=>unexplained([q.text,q.explanation,...q.choices.flatMap(c=>[c.text,c.why])].filter(Boolean),glossary).map(w=>w+' in '+q.id));
 assert.deepEqual(missing,[]);
});
test('the check above catches a word nobody explained',()=>{
 assert.deepEqual(unexplained(['Send it through XQZ and BigQuery.'],glossary),['XQZ']);
});
test('every glossary entry has a definition in both languages and every match list has both',()=>{
 for(const g of glossary){
  for(const k of ['term','es','meaning','meaningEs','example'])assert.ok(g[k]?.trim(),g.id+' '+k);
  if(g.match)assert.ok(g.match.en.length&&g.match.es.length,g.id+' match');
 }
 for(const lang of ['en','es']){
  const all=glossary.flatMap(g=>(g.match?.[lang]||[]).map(p=>p.toLowerCase()));
  assert.equal(new Set(all).size,all.length,'two entries claim the same '+lang+' word');
 }
});
test('each term is introduced by the basics page or by the first lesson that uses it',()=>{
 const byLesson=newTermsByLesson(inRoute,glossary,basicsIds),compiled=compileTerms(glossary,'en'),known=new Set(basicsIds);
 for(const l of inRoute){
  for(const id of byLesson[l.id]){assert.ok(!known.has(id),id+' introduced twice');known.add(id);}
  for(const t of lessonTexts(l))for(const {entry} of splitByTerms(t,compiled))if(entry)assert.ok(known.has(entry.id),entry.term+' used in '+l.id+' before it is introduced');
 }
});
test('the basics page is bilingual, names real terms and ships its icons',()=>{
 assert.ok(basicsIds.every(Boolean));
 assert.equal(basics.story.steps.en.length,basics.story.steps.es.length);
 for(const c of basics.cards){
  for(const f of [c.title,c.body])assert.ok(f.en&&f.es,c.id);
  assert.ok(fs.existsSync(new URL('../assets/icons/gcp/'+c.icon+'.svg',import.meta.url)),c.icon);
 }
});
test('splitting text keeps every character and links only the first mention',()=>{
 const compiled=compileTerms(glossary,'en'),text='BigQuery reads a bucket. BigQuery writes to a bucket.';
 const parts=splitByTerms(text,compiled);
 assert.equal(parts.map(p=>p.text).join(''),text);
 assert.equal(parts.filter(p=>p.entry).length,2);
 assert.deepEqual(splitByTerms('',compiled),[]);
 assert.equal(splitByTerms('no glossary yet',compileTerms([],'en'))[0].text,'no glossary yet');
});
test('the glossary size shown on the site matches the glossary',()=>{
 for(const f of ['src/app/i18n.js','src/app/views/HomeView.jsx','README.md'])assert.ok(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8').includes(String(glossary.length)),f);
});
test('the glossary is loaded on demand and stays out of the startup catalog',()=>{
 assert.ok(!('glossary' in read('dist/data/boot-catalog.json')));
 assert.deepEqual(read('dist/data/glossary.json'),glossary);
 assert.deepEqual(read('dist/data/lesson-terms.json'),newTermsByLesson(inRoute,glossary,basicsIds));
});
test('a question waits only when a later lesson teaches one of its words',()=>{
 const g=['alpha','beta','gamma'].map(id=>({id,term:id,match:{en:[id],es:[id]}}));
 const ls=[['a','alpha'],['b','beta']].map(([id,w])=>({id,title:w,sections:[]}));
 const q=(id,lesson,text,choice='none')=>({id,lesson,text,choices:[{text:choice}]});
 const later=laterQuestionsByLesson(ls,[q('now','a','alpha'),q('stem','a','beta'),q('choice','a','alpha','beta'),q('seen','b','alpha and beta'),q('never','a','gamma')],g);
 assert.deepEqual(later,{a:['stem','choice'],b:[]});
});
test('the split covers only active questions of the same lesson and leaves something for now',()=>{
 const later=read('dist/data/lesson-later.json'),active=read('dist/data/boot-catalog.json').questions.filter(q=>q.examRelevance!=='retired');
 assert.deepEqual(Object.keys(later),route);
 for(const id of route){
  const own=active.filter(q=>q.lesson===id).map(q=>q.id);
  assert.ok(later[id].every(x=>own.includes(x)),id);
  assert.ok(!own.length||later[id].length<own.length,id+' has no question for now');
 }
});
