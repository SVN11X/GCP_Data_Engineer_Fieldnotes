import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../dist/assets/lesson-block.js';
import '../dist/assets/diagram-engine.js';
import '../dist/assets/visual-stage.js';
import '../dist/assets/knowledge.js';

const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const css=read('src/styles/styles.css');

function parseVars(block){
 const out={};
 for(const m of block.matchAll(/--([\w-]+)\s*:\s*(#[0-9a-fA-F]{6})/g))out[m[1]]=m[2];
 return out;
}
function lum(hex){
 const n=hex.slice(1);
 const rgb=[0,2,4].map(i=>parseInt(n.slice(i,i+2),16)/255).map(c=>c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4);
 return 0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2];
}
function ratio(a,b){
 const [l1,l2]=[lum(a),lum(b)].sort((x,y)=>y-x);
 return (l1+0.05)/(l2+0.05);
}

test('Warm Editorial light and dark semantic color tokens meet WCAG AA 4.5:1 contrast for every text pair',()=>{
 const sys=css.slice(css.indexOf('/* Warm Technical Editorial light & dark palette'));
 const lightBlock=sys.match(/:root\{([^}]+)\}/)?.[1]||'';
 const darkBlock=sys.match(/\[data-theme=dark\]\{([^}]+)\}/)?.[1]||'';
 const light=parseVars(lightBlock),dark=parseVars(darkBlock);
 const pairs=[
  ['ink','paper'],['ink','nav-bg'],['ink','card'],['ink','surface-alt'],
  ['muted','paper'],['muted','nav-bg'],['muted','card'],['muted','surface-alt'],
  ['cta-ink','cta-bg'],['accent-warm-ink','accent-warm-bg'],
  ['blue','card'],['blue','paper'],
  ['gcp-blue-ink','gcp-blue-bg'],['gcp-blue','gcp-blue-bg'],
  ['gcp-green-ink','gcp-green-bg'],['gcp-green','gcp-green-bg'],
  ['gcp-amber-ink','gcp-amber-bg'],['gcp-amber','gcp-amber-bg'],
  ['gcp-red-ink','gcp-red-bg'],['gcp-red','gcp-red-bg'],
  ['gcp-purple-ink','gcp-purple-bg'],['gcp-purple','gcp-purple-bg'],
  ['key-ink','key-bg']
 ];
 for(const [name,vars] of [['light',light],['dark',dark]]){
  for(const [fg,bg] of pairs){
   assert.ok(vars[fg]&&vars[bg],`${name} missing token ${fg} or ${bg}`);
   const r=ratio(vars[fg],vars[bg]);
   assert.ok(r>=4.5,`${name} ${fg} (${vars[fg]}) on ${bg} (${vars[bg]}) contrast ${r.toFixed(2)}:1 < 4.5:1`);
  }
 }
});

test('lesson diagrams assign semantic GCP roles, icons and spacious 64px vertical gaps',()=>{
 const L=globalThis.FieldLessonBlock;
 assert.equal(L.nodeRole(['1. Bucket de ventas','(solo lectura)']),'storage');
 assert.equal(L.nodeRole(['2. Proceso nocturno','(su cuenta de servicio)']),'identity');
 assert.equal(L.nodeRole(['2. Workers de Dataflow','limpian y transforman']),'compute');
 assert.equal(L.nodeRole(['3. Dataset limpio','(solo escritura)']),'analytics');
 assert.equal(L.nodeRole(['IAM 403 Blocked']),'alert');
 const lessons=JSON.parse(read('content/lessons.json'));
 const lp=lessons.find(l=>l.id==='least-privilege');
 const lay=L.layoutDiagram(lp.block.diagram);
 assert.ok(lay.vw>=360);
 assert.ok(lay.nodes[1].y-(lay.nodes[0].y+lay.nodes[0].h)>=60,'vertical edge gap must be at least 60px');
 const svg=L.diagram(lp.block.diagram,lp.id);
 assert.match(svg,/lb-role-storage/);
 assert.match(svg,/lb-role-identity/);
 assert.match(svg,/lb-role-analytics/);
 assert.match(svg,/lb-node-icon/);
});

test('visual-stage Cloud Building has 8 interactive parts and pure simulator state machines work',()=>{
 const VS=globalThis.FieldVisualStage;
 assert.equal(VS.BUILDING_PARTS.length,8);
 const bHtml=VS.renderBuilding(true);
 assert.match(bHtml,/data-de-id="gcp-project-overview"/);
 assert.equal((bHtml.match(/class="de-chip /g)||[]).length,8);
 assert.doesNotMatch(bHtml,/vs-pill|bars|gears/i);
 let st=VS.simStart('least-privilege');
 assert.equal(st.mode,'broad');
 st=VS.simNext(st,{type:'attack'});
 assert.equal(VS.simOutcomeInfo('least-privilege',st).tone,'danger');
 st=VS.simNext(st,{type:'mode',value:'narrow'});
 assert.equal(st.outcome,'idle');
 st=VS.simNext(st,{type:'attack'});
 assert.equal(VS.simOutcomeInfo('least-privilege',st).tone,'success');
 let pst=VS.simStart('pipeline-contract');
 pst=VS.simNext(pst,{type:'mode',value:'no-iam'});
 pst=VS.simNext(pst,{type:'run'});
 assert.equal(VS.simOutcomeInfo('pipeline-contract',pst).tone,'danger');
 assert.match(VS.renderSimulator('least-privilege'),/data-de-id="sim-least-privilege"/);
 assert.match(VS.renderSimulator('pipeline-contract'),/data-de-id="sim-pipeline-contract"/);
});

test('redundant english-card, study-side and play/pause buttons are removed and integers replace ~',()=>{
 const app=read('src/scripts/app.js');
 const vs=read('src/scripts/visual-stage.js');
 const lb=read('src/scripts/lesson-block.js');
 const ui=read('src/scripts/study-ui.js');
 const att=read('src/scripts/attention.js');
 assert.equal((app.match(/english-card/g)||[]).length,0,'english-card must be removed everywhere');
 assert.equal((app.match(/study-side|study-grid/g)||[]).length,0,'study-side and study-grid must be removed everywhere');
 assert.doesNotMatch(vs,/vs-building-pause|Pause animation|Resume animation/);
 assert.doesNotMatch(lb,/data-lb-flow/);
 for(const [name,src] of [['app.js',app],['study-ui.js',ui],['attention.js',att],['lesson-block.js',lb]]){
  assert.doesNotMatch(src,/~\s*(?:\d|\$\{|\{)/,name+' must not contain ~ approximations');
 }
});

test('all 16 official GCP SVG icons exist cleanly and Warm Editorial @layer surfaces are applied',()=>{
 const icons=['google-cloud','cloud-storage','bigquery','dataflow','pubsub','iam','dataproc','bigtable','cloud-sql','datastream','workflows','cloud-composer','dataplex','vertex-ai','cloud-monitoring','vpc'];
 for(const icon of icons){
  const svg=read(`assets/icons/gcp/${icon}.svg`);
  assert.match(svg,/viewBox=/,`assets/icons/gcp/${icon}.svg needs viewBox`);
  assert.doesNotMatch(svg,/<script\b|\son\w+=/i,`assets/icons/gcp/${icon}.svg must be safe`);
 }
 assert.match(css,/@layer\s+reset,\s*tokens/);
 assert.match(css,/--paper:#faf9f5/);
 assert.match(css,/--paper:#111214;--nav-bg:#151619;--card:#191b1f/);
 assert.doesNotMatch(css,/#101827|#182338|#1c2c47|#263851|#213149|#385dc0/);
 assert.equal(globalThis.FieldKnowledge.gcpIcon('Pub/Sub Decoupled event delivery'),'pubsub');
 assert.equal(globalThis.FieldKnowledge.gcpIcon('Dataflow / Beam Parse, window and transform'),'dataflow');
 assert.equal(globalThis.FieldKnowledge.gcpIcon('Validation boundary Accepted record'),'workflows');
 assert.equal(globalThis.FieldKnowledge.gcpIcon('BigQuery curated table Accepted analytical output'),'bigquery');
 assert.equal(globalThis.FieldKnowledge.gcpIcon('Restricted quarantine Controlled exception path'),'iam');
});

test('dark-mode .term keeps specificity lower than dashed pill rule and dist emits hashed bundles',()=>{
 assert.doesNotMatch(css,/\[data-theme=dark\]\s*:is\([^)]*\.term\b/);
 const indexHtml=read('dist/index.html');
 assert.match(indexHtml,/src="\.\/app\/index-[A-Za-z0-9_-]+\.js"/);
 assert.match(indexHtml,/href="\.\/app\/index-[A-Za-z0-9_-]+\.css"/);
 const creditsHtml=read('dist/credits.html');
 assert.match(creditsHtml,/href="assets\/styles\.css\?v=[0-9a-f]{16}"/);
});
