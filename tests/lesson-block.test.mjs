import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../dist/assets/lesson-block.js';
const L=globalThis.FieldLessonBlock;
const lessons=JSON.parse(fs.readFileSync(new URL('../content/lessons.json',import.meta.url),'utf8'));
const withBlock=lessons.filter(l=>l.block);
test('blocks cover all nine domain 1, sixteen domain 2, ten domain 3, seven domain 4 and ten domain 5 lessons',()=>{
 assert.equal(withBlock.length,52);
 assert.equal(withBlock.filter(l=>l.domain===1).length,9);
 assert.equal(withBlock.filter(l=>l.domain===2).length,16);
 assert.equal(withBlock.filter(l=>l.domain===3).length,10);
 assert.equal(withBlock.filter(l=>l.domain===4).length,7);
 assert.equal(withBlock.filter(l=>l.domain===5).length,10);assert.ok(withBlock.every(l=>l.domain<=5));
});
test('every block has valid minutes, a connected diagram, a key fact and a three-choice check',()=>{
 for(const l of withBlock){
  const b=l.block,ids=new Set(b.diagram.nodes.map(n=>n.id));
  assert.ok(Number.isInteger(b.minutes)&&b.minutes>=2&&b.minutes<=5,l.id);
  assert.ok(b.diagram.nodes.length>=2&&ids.size===b.diagram.nodes.length,l.id);
  assert.ok(b.diagram.edges.every(x=>ids.has(x.from)&&ids.has(x.to)),l.id);
  assert.ok(b.diagram.title&&b.diagram.description&&b.diagram.width<=320,l.id);
  assert.ok(b.keyFact.trim().length>0,l.id);
  assert.equal(b.check.choices.length,3,l.id);
  assert.equal(b.check.choices.filter(c=>c.correct===true).length,1,l.id);
 }
});
test('rendering shows diagram, key fact and check, and nothing for lessons without a block',()=>{
 const html=L.render(withBlock[0]);
 assert.ok(html.indexOf('<svg')<html.indexOf('key-fact')&&html.indexOf('key-fact')<html.indexOf('lb-choice'));
 assert.match(html,/role="img"/);
 assert.equal((html.match(/data-lb-choice=/g)||[]).length,3);
 assert.equal(L.render({id:'no-block'}),'');
 assert.equal(L.render(null),'');
});
test('answers explain right and wrong choices and are pure',()=>{
 const l=withBlock[0],before=JSON.stringify(l);
 const right=l.block.check.choices.findIndex(c=>c.correct);
 assert.equal(L.answer(l,right).correct,true);
 assert.match(L.answer(l,right).text,/^Correct\./);
 const wrong=L.answer(l,(right+1)%3);
 assert.equal(wrong.correct,false);assert.match(wrong.text,/^Not quite\./);
 assert.equal(L.answer(l,9),null);
 assert.equal(JSON.stringify(l),before);
});
test('lesson text is escaped in the rendered block',()=>{
 const l={id:'x',block:{minutes:2,diagram:{title:'<t>',description:'d',width:280,height:100,nodes:[{id:'a',lines:['<b>'],x:0,y:0,w:100,h:40},{id:'b',lines:['c'],x:0,y:60,w:100,h:40}],edges:[{from:'a',to:'b'}]},keyFact:'<i>',check:{question:'q',choices:[{text:'a',correct:true,why:'w'},{text:'b',why:'w'},{text:'c',why:'w'}]}}};
 const html=L.render(l);
 assert.ok(!html.includes('<b>')&&!html.includes('<i>')&&!html.includes('<t>'));
});
test('data flow plays continuously without UI button and stops under reduced motion',()=>{
 assert.deepEqual(L.flowPlan(false),{animate:true,infinite:true,control:false});
 assert.deepEqual(L.flowPlan(true),{animate:false,infinite:false,control:false});
});
test('render embeds official GCP icons and continuous playing flow without pause button',()=>{
 const l=withBlock[0],html=L.render(l);
 assert.doesNotMatch(html,/data-lb-flow/);
 assert.equal((html.match(/class="lb-dot/g)||[]).length,l.block.diagram.edges.length*2);
 assert.match(html,/data-flow="playing"/);
 assert.match(html,/<image href="assets\/icons\/gcp\/[^"]+\.svg"/);
});
test('the video of a lesson block is lazy, captioned in two languages and absent elsewhere',()=>{
 const withVideo=withBlock.filter(l=>l.block.video);
 assert.deepEqual(withVideo.map(l=>l.id).sort(),['processing-engine','pubsub-contracts','warehouse-model']);
 const html=L.render(withVideo[0]);
 assert.match(html,/<video controls preload="none" width="854" height="480" poster="/);
 assert.doesNotMatch(html,/autoplay/);
 assert.equal((html.match(/<track kind="captions"/g)||[]).length,2);
 assert.ok(!L.render(withBlock.find(l=>!l.block.video)).includes('<video'));
});
test('a diagram node that pins an icon names a file that exists, and every node has a title and an explanation',()=>{
 for(const l of lessons.filter(l=>l.block))for(const n of l.block.diagram.nodes){
  if(n.icon)assert.ok(fs.existsSync(`assets/icons/gcp/${n.icon}.svg`),l.id+' '+n.icon);
  assert.equal(n.lines.length,2,l.id+' '+n.id);
 }
});
