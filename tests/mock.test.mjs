import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pickExam,domainQuotas,isReserved,seenIds} from '../src/app/mock.js';
import {sanitizeProgress} from '../src/app/store.js';

const read=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'));
const domains=read('content/domains.json');
const pool=read('content/curated.json').filter(q=>q.timed!==false);
const reserved=pool.filter(q=>q.mockOnly);
const none=new Set();

test('the first full exam has only new reserved cases, with the official weights',()=>{
 const quotas=domainQuotas(domains,50);
 for(let i=0;i<20;i++){
  const picked=pickExam(pool,domains,50,none,true);
  assert.equal(new Set(picked.map(q=>q.id)).size,50);
  assert.ok(picked.every(q=>q.mockOnly));
  for(const d of domains)assert.equal(picked.filter(q=>q.domain===d.id).length,quotas[d.id]);
 }
});
test('the second full exam is also all new, and the third uses other new questions before seen ones',()=>{
 const seen=new Set(pickExam(pool,domains,50,none,true).map(q=>q.id));
 const second=pickExam(pool,domains,50,seen,true);
 assert.equal(second.length,50);
 assert.ok(second.every(q=>q.mockOnly&&!seen.has(q.id)));
 for(const q of second)seen.add(q.id);
 assert.ok(pickExam(pool,domains,50,seen,true).every(q=>!seen.has(q.id)));
});
test('a short exam does not use up reserved cases',()=>{
 for(let i=0;i<20;i++){const picked=pickExam(pool,domains,15,none,false);assert.equal(picked.length,15);assert.ok(picked.every(q=>!q.mockOnly));}
});
test('when everything was seen, an exam still has its full length',()=>{
 assert.equal(pickExam(pool,domains,50,new Set(pool.map(q=>q.id)),true).length,50);
});
test('a reserved case opens for practice after one answer',()=>{
 const q=reserved[0];
 assert.equal(isReserved(q,seenIds({})),true);
 assert.equal(isReserved(q,seenIds({attempts:[{id:q.id,correct:false}]})),false);
 assert.equal(isReserved(q,seenIds({mockSeen:[q.id]})),false,'a case left blank was shown in the results');
 assert.deepEqual(sanitizeProgress({version:1,mockSeen:[q.id]}).data.mockSeen,[q.id]);
});
test('reserved cases are long scenarios and their text is not sent with the start page or the search',()=>{
 assert.equal(reserved.length,100);
 for(const q of reserved)assert.ok(q.text.length>=280,q.id);
 const boot=read('dist/data/boot-catalog.json').questions.filter(q=>q.mockOnly);
 assert.equal(boot.length,100);assert.ok(boot.every(q=>q.text===''));
 const ids=new Set(reserved.map(q=>q.id));
 assert.ok(read('dist/data/search-index.json').documents.every(d=>!ids.has(d.id)));
});
