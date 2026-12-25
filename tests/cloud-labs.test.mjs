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
 assert.equal(data.labs.length,9);
 for(const x of data.labs){
  assert.equal(lessons.find(l=>l.id===x.lesson)?.domain,x.domain,x.id);
  for(const id of x.references)assert.equal(sources[id]?.kind,'official',id);
 }
 assert.ok(sources.projectdelete);
});
test('the clean-up deletes everything that a lab creates',()=>{
 for(const x of data.labs){
  const made=codes(x),gone=x.cleanup.code;
  const names=[...made.matchAll(/CREATE SCHEMA (\w+)|mk --dataset (\w+)|buckets create (\S+)|topics create ([\w-]+)|subscriptions create ([\w-]+)|service-accounts create ([\w-]+)|-m venv ([\w-]+)|mkdir -p (~\/[\w-]+)/g)].map(m=>m.slice(1).find(Boolean));
  assert.ok(names.length,x.id);
  for(const n of names)assert.ok(gone.includes(n)||(n==='airflow-env'&&gone.includes('rm -r ~/airflow-lab'))||(n==='lab-dataflow'&&/service-accounts delete \$WORKER/.test(gone)),x.id+' leaves '+n);
  const roles=(s,verb)=>[...s.matchAll(/for ROLE in ([^;]+);[^;]*?projects (add|remove)-iam/g)].filter(m=>m[2]===verb).map(m=>m[1]);
  assert.deepEqual(roles(gone,'remove'),roles(made,'add'),x.id+' leaves roles');
 }
});
test('only three labs are free, and none of them creates paid resources',()=>{
 assert.deepEqual(data.labs.filter(x=>!x.billing).map(x=>x.id),['partition','airflow','slow-query']);
 assert.doesNotMatch(codes(lab('airflow')),/gcloud|bq /);
 assert.doesNotMatch(codes(lab('partition')),/^(INSERT|UPDATE|DELETE|MERGE)/m);
 assert.doesNotMatch(codes(lab('slow-query')),/^(INSERT|UPDATE|DELETE|MERGE)/m);
});
test('the slow query lab promises what its tables give',()=>{
 const N=200000,ids=Array.from({length:N},(_,i)=>i+1),mine=ids.filter(x=>x%1000===7),sum=mine.reduce((s,x)=>s+x%100,0),f=x=>x.toLocaleString('en-US');
 const steps=lab('slow-query').steps;for(const i of [1,2])assert.ok(steps[i].code.includes(`GENERATE_ARRAY(1, ${N})`)&&steps[i].code.includes('MOD(n, 1000) AS customer_id'));
 for(const l of ['en','es']){for(const x of [mine.length**2,sum*mine.length])assert.ok(steps[3].expect[l].includes(f(x)),l+' '+x);for(const x of [mine.length,sum])assert.ok(steps[4].expect[l].includes(f(x)),l+' '+x);}
});
test('the model lab always tests with rows that the model did not see',()=>{
 const steps=lab('penguins').steps,split=s=>s.code.match(/MOD\(ABS\(FARM_FINGERPRINT\(TO_JSON_STRING\(p\)\)\), 5\) (!?=) 0/)?.[1];
 assert.deepEqual([2,3,5,6].map(i=>split(steps[i])),['!=','=','!=','=']);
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
test('the Airflow lab promises what its file gives',()=>{
 const steps=lab('airflow').steps,parse=s=>s.trim().split('\n').map(l=>l.split(','));
 const rows=[...parse(steps[1].code.split("<<'EOF'\n")[1].split('\nEOF')[0]).slice(1),...parse(steps.at(-1).code.match(/echo '([^']+)'/)[1])];
 const day=d=>{const x=rows.filter(r=>r[0]===d);return `orders: ${x.length}, total: ${x.reduce((n,r)=>n+Number(r[2]),0)}`;};
 for(const l of ['en','es']){
  for(const [i,d] of [[3,'2026-01-01'],[4,'2026-01-01'],[4,'2026-01-02'],[6,'2026-01-03']])assert.ok(steps[i].expect[l].includes(day(d)),l+' '+d);
 }
 assert.ok(!steps[1].code.includes('2026-01-03'));
});
test('no statement writes to a table while it reads an older version of it',()=>{
 for(const x of data.labs)for(const s of x.steps)if(s.code.includes('FOR SYSTEM_TIME'))assert.doesNotMatch(s.code,/^(INSERT|UPDATE|DELETE|MERGE)/m);
});
test('the labs are loaded on demand',()=>{
 assert.deepEqual(read('dist/data/cloud-labs.json'),data);
 assert.ok(!('cloud-labs' in read('dist/data/boot-catalog.json')));
});
