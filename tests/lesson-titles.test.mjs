import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'));
const lessons=read('content/lessons.json');

test('every lesson title names its topic before the colon, in both languages',()=>{
 for(const l of lessons){
  const es=read(`content/es/lessons-d${l.domain}.json`)[l.id].title.es;
  for(const t of [l.title,es]){
   assert.match(t,/^[^:]{3,60}: \S/,l.id);
   assert.ok(t.length<=80,l.id+' is too long: '+t);
  }
 }
 assert.equal(new Set(lessons.map(l=>l.title)).size,lessons.length);
});
test('section titles name their topic and are short, in both languages',()=>{
 for(const l of lessons){
  const es=read(`content/es/lessons-d${l.domain}.json`)[l.id];
  const titles=l.sections.map((s,i)=>[s.title,es[`sections.${i}.title`].es]);
  titles.forEach((pair,i)=>{
   for(const t of pair){
    assert.ok(t.startsWith(`${i+1}. `),l.id+' '+t);
    assert.ok(t.length<=78,l.id+' is too long: '+t);
    assert.doesNotMatch(t,/^\d+\. (Walk through|Learn|Know|Recorre|Aprende|Conoce)\b/,l.id);
   }
  });
  assert.equal(new Set(titles.map(p=>p[0])).size,titles.length,l.id);
 }
});
