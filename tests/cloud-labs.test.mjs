import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'));
const data=read('content/cloud-labs.json'),sources=read('content/sources.json'),lessons=read('content/lessons.json');
const lab=id=>data.labs.find(x=>x.id===id);
const codes=x=>x.steps.map(s=>s.code).join('\n');

test('every lab is complete in both languages, with a lesson and official sources',()=>{
 const walk=(v,path)=>{
  if(!v||typeof v!=='object')return;
  if('en' in v||'es' in v){for(const k of ['en','es']){assert.ok(v[k]?.trim(),path+' '+k);assert.doesNotMatch(v[k],/[;—–]/,path);}return;}
  for(const [k,x] of Object.entries(v))walk(x,path+'/'+k);
 };
 walk(data,'labs');
 assert.equal(data.labs.length,6);
 for(const x of data.labs){
  assert.equal(lessons.find(l=>l.id===x.lesson)?.domain,x.domain,x.id);
  for(const id of x.references)assert.equal(sources[id]?.kind,'official',id);
 }
 assert.ok(sources.projectdelete);
});
test('the clean-up deletes everything that a lab creates',()=>{
 for(const x of data.labs){
  const made=codes(x),gone=x.cleanup.code;
  const names=[...made.matchAll(/CREATE SCHEMA (\w+)|mk --dataset (\w+)|buckets create (\S+)|topics create ([\w-]+)|subscriptions create ([\w-]+)|service-accounts create ([\w-]+)|-m venv ([\w-]+)/g)].map(m=>m.slice(1).find(Boolean));
  assert.ok(names.length,x.id);
  for(const n of names)assert.ok(gone.includes(n)||(n==='lab-dataflow'&&/service-accounts delete \$WORKER/.test(gone)),x.id+' leaves '+n);
  const roles=(s,verb)=>[...s.matchAll(/for ROLE in ([^;]+);[^;]*?projects (add|remove)-iam/g)].filter(m=>m[2]===verb).map(m=>m[1]);
  assert.deepEqual(roles(gone,'remove'),roles(made,'add'),x.id+' leaves roles');
 }
});
test('the sandbox lab needs no billing and changes no rows',()=>{
 assert.deepEqual(data.labs.filter(x=>!x.billing).map(x=>x.id),['partition']);
 assert.doesNotMatch(codes(lab('partition')),/^(INSERT|UPDATE|DELETE|MERGE)/m);
});
test('the numbers a learner should see are true',()=>{
 const today=Array.from({length:300000},(_,i)=>i+1).filter(n=>n%30===0);
 const expected=lab('partition').steps[3].expect.en;
 assert.ok(expected.includes(today.length.toLocaleString('en-US')));
 assert.ok(expected.includes(today.reduce((s,n)=>s+n%100,0).toLocaleString('en-US')));
 assert.ok(lab('recover').steps.at(-1).expect.en.includes(String([1,2,3,4,5].reduce((s,n)=>s+n*10,0))));
});
test('the Dataflow lab promises what its file gives',()=>{
 const steps=lab('dataflow').steps,rows=steps[0].code.split("<<'EOF'\n")[1].split('\nEOF')[0].split('\n').slice(1).map(l=>l.split(','));
 const good=rows.filter(r=>/^\d+$/.test(r[2])),bad=rows.filter(r=>!/^\d+$/.test(r[2])),sum=s=>good.filter(r=>r[1]===s).reduce((n,r)=>n+Number(r[2]),0);
 assert.ok(steps[2].expect.en.includes(good.length+' lines that start with orders and '+bad.length));
 assert.ok(steps.at(-1).expect.en.includes(`Lima has ${sum('Lima')} and Quito has ${sum('Quito')}`));
 assert.ok(steps.at(-1).expect.en.includes(bad[0].join(',')));
});
test('no statement writes to a table while it reads an older version of it',()=>{
 for(const x of data.labs)for(const s of x.steps)if(s.code.includes('FOR SYSTEM_TIME'))assert.doesNotMatch(s.code,/^(INSERT|UPDATE|DELETE|MERGE)/m);
});
test('the labs are loaded on demand',()=>{
 assert.deepEqual(read('dist/data/cloud-labs.json'),data);
 assert.ok(!('cloud-labs' in read('dist/data/boot-catalog.json')));
});
