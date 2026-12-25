import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {applyImportedReview} from '../src/app/store.js';

const read=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'));
const items=read('content/imported-review.json').items;
const imported=read('content/imported.json').questions;
const boot=Object.fromEntries(read('dist/data/boot-catalog.json').questions.map(q=>[q.id,q]));

test('every active imported question without a review has an answer check',()=>{
 const open=imported.filter(q=>items[q.id].examRelevance!=='retired'&&q.status==='unreviewed');
 assert.equal(open.length,228);
 assert.ok(open.every(q=>items[q.id].keyCheck));
 assert.equal(open.filter(q=>items[q.id].keyCheck.verdict==='confirmed').length,183);
});
test('a confirmed answer has official evidence and a score, and a doubtful one has no score',()=>{
 for(const q of imported){
  const check=items[q.id].keyCheck;if(!check)continue;
  const shown=applyImportedReview(q,items[q.id]),confirmed=check.verdict==='confirmed';
  assert.equal(shown.gradable,confirmed,q.id);
  assert.equal(boot[q.id].gradable,confirmed,q.id);
  assert.deepEqual(shown.sourceAnswer,q.sourceAnswer);
  if(confirmed)assert.ok(check.evidence.length&&check.evidence.every(u=>/^https:\/\/(((docs\.)?cloud|developers)\.google\.com|(beam|airflow)\.apache\.org)\//.test(u)),q.id);
 }
});
