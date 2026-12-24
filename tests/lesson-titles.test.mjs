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
