import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {usesSql} from '../src/app/terms.js';
const read=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'));
const sql=read('content/sql.json'),sources=read('content/sources.json'),lessons=read('content/lessons.json');

/* SQLite has no MERGE and no QUALIFY. These say the same in its dialect. */
const MERGE='INSERT INTO shop.orders SELECT * FROM shop.new_orders WHERE true ON CONFLICT(order_id) DO UPDATE SET total=excluded.total';
const LATEST='SELECT order_id,status FROM (SELECT *,ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY changed_at DESC,seq DESC) AS n FROM shop.order_status) WHERE n=1 ORDER BY order_id';
const inSqlite=s=>s.startsWith('MERGE')?MERGE:s.includes('QUALIFY')?LATEST:s;

function shop(uniqueOrders){
 const db=new DatabaseSync(':memory:');
 db.exec("ATTACH ':memory:' AS shop");
 for(const [name,t] of Object.entries(sql.tables)){
  db.exec(`CREATE TABLE shop.${name} (${t.columns.map(c=>c+(uniqueOrders&&name==='orders'&&c==='order_id'?' PRIMARY KEY':''))})`);
  const insert=db.prepare(`INSERT INTO shop.${name} VALUES (${t.columns.map(()=>'?')})`);
  for(const r of t.rows)insert.run(...r);
 }
 return db;
}
function run(query,then,times=1){
 const db=shop(query.startsWith('MERGE'));
 if(then)for(let i=0;i<times;i++)db.exec(inSqlite(query));
 const q=db.prepare(then||inSqlite(query));
 return {columns:q.columns().map(c=>c.name),rows:q.all().map(r=>Object.values(r))};
}
const code=s=>s.lines.map(l=>l.code).join('\n');
const step=id=>sql.steps.find(s=>s.id===id);

test('every result shown on the SQL page is what the query returns',()=>{
 for(const s of sql.steps){
  assert.deepEqual(run(code(s),s.then),s.result,s.id);
  for(const v of s.variants)if(v.result)assert.deepEqual(run(v.sql,v.then),v.result,s.id+' '+v.title.en);
 }
 for(const q of sql.review)if(q.sql)assert.deepEqual(run(q.sql),q.result,q.id);
});
test('the numbers in the explanations are true',()=>{
 assert.equal(run(code(step('merge')),step('merge').then,2).rows.length,5);
 const insert=step('merge').variants.find(v=>v.kind==='mistake');
 assert.equal(run(insert.sql,insert.then,2).rows.length,insert.result.rows.length+2);
 assert.deepEqual(run('SELECT SUM(total) AS t FROM shop.orders').rows,[[200]]);
 assert.deepEqual(step('join').variants[0].result.rows,[[350]]);
 for(const [id,total] of run('SELECT order_id,SUM(amount) AS t FROM shop.order_items GROUP BY order_id').rows)assert.equal(total,sql.tables.orders.rows.find(r=>r[0]===id)[3],'products of order '+id);
});
test('the SQL page is complete in both languages and cites official sources',()=>{
 const walk=(v,path)=>{
  if(!v||typeof v!=='object')return;
  if('en' in v||'es' in v){for(const k of ['en','es']){assert.ok(v[k]?.trim(),path+' '+k);assert.doesNotMatch(v[k],/[;—–]/,path);}return;}
  for(const [k,x] of Object.entries(v))walk(x,path+'/'+k);
 };
 walk(sql,'sql');
 assert.equal(sql.steps.length,8);
 assert.deepEqual(sql.review.map(q=>q.step),sql.steps.map(s=>s.id));
 for(const s of sql.steps)assert.equal(s.variants.filter(v=>v.kind==='mistake').length,1,s.id);
 for(const q of [...sql.steps.map(s=>s.predict),...sql.review])assert.ok(q.options[q.answer]&&q.options.length===3);
 for(const x of [...sql.steps,sql.practice])for(const id of x.references)assert.equal(sources[id]?.kind,'official',id);
});
test('the SQL page is loaded on demand and lessons with SQL link to it',()=>{
 assert.deepEqual(read('dist/data/sql.json'),sql);
 assert.ok(!('sql' in read('dist/data/boot-catalog.json')));
 const linked=lessons.filter(usesSql).map(l=>l.id);
 assert.ok(linked.includes('sql-grain')&&linked.includes('warehouse-model'));
 assert.ok(linked.length<lessons.length/2,'only the lessons that use SQL');
});
