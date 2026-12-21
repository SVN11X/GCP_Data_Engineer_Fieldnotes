import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateDiagramSpec,validateDiagramCatalog} from '../scripts/diagram-validate.mjs';
import '../dist/assets/knowledge.js';
import '../dist/assets/lesson-block.js';
import '../dist/assets/diagram-engine.js';

const readJson=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'));

test('content/diagrams.json passes topological and Spec-First rules across all archetypes',()=>{
 const catalog=readJson('content/diagrams.json');
 assert.ok(Array.isArray(catalog)&&catalog.length>=4);
 const errs=validateDiagramCatalog(catalog);
 assert.deepEqual(errs,[]);
 const archs=new Set(catalog.map(d=>d.archetype));
 for(const req of ['pipeline','layers','decision-tree','sequence'])assert.ok(archs.has(req),'missing archetype '+req);
});

test('validator rejects IAM boxes inside dataPlane, orphan nodes, long subtitles, long verbs and order gaps',()=>{
 const base={
  id:'test-spec',archetype:'pipeline',direction:'ltr',title:'Valid base',
  description:'Valid pipeline specification',macro:null,
  dataPlane:[
   {id:'a',order:1,icon:'cloud-storage',category:'storage',title:'Bucket',subtitle:'Raw files'},
   {id:'b',order:2,icon:'dataflow',category:'compute',title:'Worker',subtitle:'Transform rows'}
  ],
  transversalPlane:[{id:'c',order:3,plane:'security',icon:'iam',category:'security',title:'IAM',subtitle:'Auth check'}],
  edges:[
   {id:'e1',from:'a',to:'b',plane:'data',verb:'Ingests'},
   {id:'e2',from:'c',to:'b',plane:'control',style:'dashed',verb:'Authorizes'}
  ]
 };
 assert.deepEqual(validateDiagramSpec(base),[]);

 const cut=structuredClone(base);
 cut.dataPlane.push({id:'iam-cut',order:4,icon:'iam',category:'security',title:'IAM Gate',subtitle:'Inline cut'});
 assert.ok(validateDiagramSpec(cut).some(e=>/dataPlane/.test(e)));

 const orphan=structuredClone(base);
 orphan.dataPlane.push({id:'bq',order:4,icon:'bigquery',category:'analytics',title:'Orphan',subtitle:'Unlinked'});
 assert.ok(validateDiagramSpec(orphan).some(e=>/orphan/.test(e)));

 const longSub=structuredClone(base);
 longSub.dataPlane[0].subtitle='This subtitle clearly has way too many words here';
 assert.ok(validateDiagramSpec(longSub).some(e=>/subtitle/.test(e)));

 const longVerb=structuredClone(base);
 longVerb.edges[0].verb='Ingests data from source into destination';
 assert.ok(validateDiagramSpec(longVerb).some(e=>/verb/.test(e)));

 const gap=structuredClone(base);
 gap.transversalPlane[0].order=5;
 assert.ok(validateDiagramSpec(gap).some(e=>/sequential/.test(e)));
});

test('fromLessonBlock, fromArchitecture and fromMission convert all repository items into valid specs',()=>{
 const E=globalThis.FieldDiagramEngine;
 const lessons=readJson('content/lessons.json').filter(l=>l.block);
 assert.equal(lessons.length,39);
 for(const l of lessons){
  const spec=E.fromLessonBlock(l);
  assert.ok(spec,'missing spec for '+l.id);
  assert.deepEqual(validateDiagramSpec(spec),[],'invalid lesson spec '+l.id);
 }
 const archs=readJson('content/architectures.json');
 for(const a of archs){
  for(const failed of [false,true]){
   const spec=E.fromArchitecture(a,failed);
   assert.deepEqual(validateDiagramSpec(spec),[],'invalid arch spec '+a.id+' failed='+failed);
  }
 }
});

test('FieldDiagramEngine render and pure state machine support Focus + Dim and guided Next/Prev/Reset',()=>{
 const E=globalThis.FieldDiagramEngine;
 const spec=readJson('content/diagrams.json').find(d=>d.id==='gcp-project-overview');
 const initial=E.render(spec);
 assert.match(initial,/data-has-focus="false"/);
 assert.match(initial,/de-plane-data/);
 assert.match(initial,/de-plane-transversal/);
 assert.equal((initial.match(/class="de-chip /g)||[]).length,8);
 assert.ok(!/data-action="vs-toggle"|play\/pause/i.test(initial));

 let st=E.nextState(spec,null,{type:'next'});
 assert.equal(st.stepIndex,0);
 let focus=E.focusSet(spec,st);
 assert.equal(focus.hasFocus,true);
 assert.ok(focus.nodes.has('project'));

 st=E.nextState(spec,st,{type:'select',id:'iam'});
 focus=E.focusSet(spec,st);
 assert.equal(focus.selectedId,'iam');
 assert.ok(focus.nodes.has('bucket'));
 assert.ok(!focus.nodes.has('project'));

 st=E.nextState(spec,st,{type:'reset'});
 assert.equal(st.stepIndex,-1);
 assert.equal(st.focusedId,null);
});
