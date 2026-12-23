import test from 'node:test';
import assert from 'node:assert/strict';
import {readiness,GOAL,MANUAL} from '../src/app/readiness.js';
import {sanitizeProgress} from '../src/app/store.js';
const questions=[...Array(40)].map((_,i)=>({id:'q'+i,domain:i<20?1:2,...(i===19?{examRelevance:'retired'}:{})}));
const catalog={questions,lessons:[{id:'a'},{id:'b'}],domains:[{id:1},{id:2}]};
const attempts=(n,wrong,from=0)=>[...Array(n)].map((_,i)=>({id:'q'+(from+i),correct:i>=wrong}));
const at=p=>readiness(catalog,p,'2026-12-23');

test('a new learner has no goal met, not even the empty review list',()=>{
 const r=at({});
 assert.equal(r.met,0);
 assert.equal(r.total,1+2+1+MANUAL.length);
 assert.equal(r.lessons.next,'a');
});
test('a domain needs enough questions and enough right answers',()=>{
 assert.equal(at({attempts:attempts(GOAL.answered-1,0)}).domains[0].done,false);
 assert.deepEqual(at({attempts:attempts(15,3)}).domains[0],{id:1,answered:15,percent:80,done:true});
 assert.equal(at({attempts:attempts(15,4)}).domains[0].done,false);
 assert.equal(at({attempts:attempts(15,0)}).domains[1].answered,0);
});
test('the last answer counts, and archived or unknown questions do not',()=>{
 const again=[...attempts(15,15),...attempts(15,0)];
 assert.equal(at({attempts:again}).domains[0].percent,100);
 assert.equal(at({attempts:[...again,{id:'q0',correct:false}]}).domains[0].percent,93);
 assert.equal(at({attempts:[{id:'q19',correct:true},{id:'gone',correct:true}]}).domains[0].answered,0);
});
test('reviews waiting today keep that goal open',()=>{
 const p={attempts:attempts(1,0),srs:{q0:{due:'2026-12-23'}}};
 assert.deepEqual(at(p).review,{done:false,due:1,started:true});
 assert.equal(at({...p,srs:{q0:{due:'2026-12-24'}}}).review.done,true);
});
test('everything met reaches the total and the marks survive a backup',()=>{
 const p={completed:['a','b'],attempts:[...attempts(15,0),...attempts(15,0,20)],ready:MANUAL};
 const r=at(p);
 assert.equal(r.met,r.total);
 assert.deepEqual(sanitizeProgress({version:1,ready:['sql','sql',3]}).data.ready,['sql']);
 assert.deepEqual(sanitizeProgress({version:1}).data.ready,[]);
});
