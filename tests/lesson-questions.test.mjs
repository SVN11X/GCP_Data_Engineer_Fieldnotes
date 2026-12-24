import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {importedDomainsFor} from '../src/app/store.js';
const read=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'));
const boot=read('dist/data/boot-catalog.json'),review=read('dist/data/imported-review.json').items;
const files=new Map(boot.domains.map(d=>[d.id,read('dist/data/imported/domain-'+d.id+'.json')]));
const active=boot.questions.filter(q=>q.origin==='imported'&&q.examRelevance!=='retired');

test('a lesson reaches every active imported question that its card announces',()=>{
 for(const l of boot.lessons){
  const shown=importedDomainsFor(l,boot.questions).flatMap(d=>files.get(d)).filter(q=>review[q.id].lesson===l.id&&review[q.id].examRelevance!=='retired').map(q=>q.id);
  assert.deepEqual(shown.sort(),active.filter(q=>q.lesson===l.id).map(q=>q.id).sort(),l.id);
 }
});
test('a lesson loads only the domains it needs, its own first',()=>{
 const q=(domain,lesson='a',extra={})=>({origin:'imported',lesson,domain,...extra});
 const lesson={id:'a',domain:3};
 assert.deepEqual(importedDomainsFor(lesson,[q(5),q(1),q(3),q(1)]),[3,1,5]);
 assert.deepEqual(importedDomainsFor(lesson,[q(2,'b'),q(4,'a',{examRelevance:'retired'}),q(1,'a',{origin:'authored'})]),[]);
});
