/* Spec-first Google Cloud Project diagram and interactive action simulators (decision 0010). */
(function(root){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const BUILDING_PARTS=[
 {id:'project',num:'1',label:'Project',role:'storage',
  title:'1. Project',
  body:'Your team workspace and billing boundary in Google Cloud. Every bucket, table and running program lives inside one project.'},
 {id:'resource',num:'2',label:'Resource',role:'storage',
  title:'2. Resource',
  body:'Any concrete piece created inside a project, such as a storage bucket, a BigQuery table or a Dataflow job.'},
 {id:'bucket',num:'3',label:'Cloud Storage bucket',role:'storage',
  title:'3. Cloud Storage bucket',
  body:'The cloud loading dock for raw files of any format, such as daily CSV exports, JSON logs or backups.'},
 {id:'pipeline',num:'4',label:'Pipeline, source and sink',role:'compute',
  title:'4. Pipeline, source and sink',
  body:'A pipeline reads from a source (origin), transforms records inside Dataflow workers, and writes to a sink (destination).'},
 {id:'bigquery',num:'5',label:'BigQuery dataset and table',role:'analytics',
  title:'5. BigQuery dataset and table',
  body:"BigQuery is Google Cloud's serverless analytics warehouse. A dataset groups related SQL tables of rows and columns."},
 {id:'iam',num:'6',label:'IAM security gate',role:'identity',
  title:'6. IAM (Identity and Access Management)',
  body:'The security guard at every room door. Every rule checks who asks (principal), what they can do (role) and where (resource).'},
 {id:'principal',num:'7',label:'Principal and service account',role:'identity',
  title:'7. Principal and service account',
  body:'A principal is an identity asking for access. Humans use email or groups, while automated programs use a service account.'},
 {id:'role',num:'8',label:'Role',role:'identity',
  title:'8. Role',
  body:'A named bundle of permissions. Broad roles like Project Owner open the whole building, while narrow roles open one room.'}
];

const FALLBACK_OVERVIEW={
 id:'gcp-project-overview',archetype:'pipeline',direction:'ltr',
 title:'Google Cloud building map',
 description:'Data flows left to right from Cloud Storage through Dataflow to BigQuery while IAM authorizes resources from a parallel plane.',
 macro:{id:'project',order:1,icon:'google-cloud',category:'storage',title:'Project',subtitle:'Workspace and billing boundary',
  inner:{id:'resource',order:2,icon:'vpc',category:'storage',title:'Resource',subtitle:'Buckets, workers and tables'}},
 dataPlane:[
  {id:'bucket',order:3,icon:'cloud-storage',category:'storage',title:'Cloud Storage bucket',subtitle:'Raw CSV and JSON landing'},
  {id:'pipeline',order:4,icon:'dataflow',category:'compute',title:'Pipeline, source and sink',subtitle:'Workers transform records'},
  {id:'bigquery',order:5,icon:'bigquery',category:'analytics',title:'BigQuery dataset and table',subtitle:'Clean SQL analytics tables'}
 ],
 transversalPlane:[
  {id:'iam',order:6,plane:'security',icon:'ms-shield-lock',category:'security',title:'IAM security gate',subtitle:'Central permission policy'},
  {id:'principal',order:7,plane:'security',icon:'ms-person',category:'security',title:'Principal and service account',subtitle:'Identity asking for access'},
  {id:'role',order:8,plane:'security',icon:'ms-vpn-key',category:'security',title:'Role',subtitle:'Broad or narrow keycard'}
 ],
 edges:[
  {id:'e1',from:'bucket',to:'pipeline',plane:'data',verb:'Ingests'},
  {id:'e2',from:'pipeline',to:'bigquery',plane:'data',verb:'Writes'},
  {id:'e3',from:'iam',to:'bucket',plane:'control',style:'dashed',verb:'Authorizes'},
  {id:'e4',from:'iam',to:'pipeline',plane:'control',style:'dashed',verb:'Authorizes'},
  {id:'e5',from:'iam',to:'bigquery',plane:'control',style:'dashed',verb:'Authorizes'},
  {id:'e6',from:'principal',to:'iam',plane:'control',style:'dashed',verb:'Requests'},
  {id:'e7',from:'role',to:'iam',plane:'control',style:'dashed',verb:'Grants'}
 ],
 steps:[
  {order:1,focus:['project','resource'],edges:[],caption:'Every resource and private network route lives inside a Google Cloud Project.'},
  {order:2,focus:['bucket','pipeline'],edges:['e1'],caption:'Dataflow workers ingest raw CSV and JSON objects from the Cloud Storage bucket.'},
  {order:3,focus:['pipeline','bigquery'],edges:['e2'],caption:'Transformed records are written into organized BigQuery analytics tables.'},
  {order:4,focus:['iam','principal','role','bucket','pipeline','bigquery'],edges:['e3','e4','e5','e6','e7'],caption:'IAM operates as a parallel security plane, evaluating principals and roles before allowing each action.'}
 ],
 details:Object.fromEntries(BUILDING_PARTS.map(p=>[p.id,{summary:p.body}]))
};

let simState={
 'least-privilege':{mode:'broad',outcome:'idle',runs:0},
 'pipeline-contract':{mode:'ok',outcome:'idle',runs:0}
};

function simStart(id){
 if(id==='least-privilege')return {mode:'broad',outcome:'idle',runs:0};
 if(id==='pipeline-contract')return {mode:'ok',outcome:'idle',runs:0};
 return null;
}

function simNext(state,event){
 const s=state||{mode:'broad',outcome:'idle',runs:0};
 if(!event||typeof event!=='object')return s;
 if(event.type==='mode')return {...s,mode:event.value,outcome:'idle'};
 if(event.type==='run')return {...s,outcome:'normal',runs:(s.runs||0)+1};
 if(event.type==='attack')return {...s,outcome:'attack',runs:(s.runs||0)+1};
 if(event.type==='reset')return {...s,outcome:'idle',runs:0};
 return s;
}

function simOutcomeInfo(id,st){
 if(id==='least-privilege'){
  if(st.outcome==='idle')return {tone:'info',text:'Pick a permission setup, then run a normal load or simulate a leaked key or bug.'};
  if(st.outcome==='normal')return {tone:'success',text:'Normal nightly load finished: Sales bucket read, Sales dataset updated, Payroll and IAM untouched.'};
  if(st.mode==='broad')return {tone:'danger',text:'4 of 4 resources exposed! Project Owner gave the broken script keys to Payroll and Project IAM.'};
  return {tone:'success',text:'Blocked by IAM! The dedicated service account stayed inside Sales, and IAM 403 shields protected Payroll and billing.'};
 }
 if(id==='pipeline-contract'){
  if(st.outcome==='idle')return {tone:'info',text:'Choose a setup, then send a batch of orders to see where the pipeline succeeds or stops.'};
  if(st.mode==='ok')return {tone:'success',text:'Orders delivered! Workers had both IAM permissions and network reachability to Pub/Sub, Google APIs and BigQuery.'};
  if(st.mode==='no-iam')return {tone:'danger',text:'Job started, yet workers failed with IAM 403! Submitting a job does not grant source or sink roles to the worker.'};
  return {tone:'danger',text:'Job started, yet workers timed out! Private workers need firewall routes and Private Google Access to reach endpoints.'};
 }
 return {tone:'info',text:''};
}

function leastPrivilegeSpec(st){
 const broad=st.mode==='broad',atk=st.outcome==='attack',norm=st.outcome==='normal';
 const actorCat=atk?(broad?'alert':'security'):broad?'analytics':'security';
 const actorSub=atk?'Key leaked or bug!':norm?'Normal job run':(broad?'Role: Project Owner':'Role: Sales SA only');
 const hrDanger=atk&&broad,hrBlocked=atk&&!broad;
 const tCat=hrDanger?'alert':broad?'analytics':'security';
 const iCat=hrDanger?'alert':broad?'analytics':'security';
 const dataPlane=[
  {id:'loader',order:1,icon:'dataflow',category:actorCat,title:'Nightly loader',subtitle:actorSub},
  {id:'sales-bkt',order:2,icon:'cloud-storage',category:'storage',title:'Sales bucket (read)',subtitle:norm||atk?'Allowed':'Waiting for action'},
  {id:'sales-bq',order:3,icon:'bigquery',category:'analytics',title:'Sales dataset (write)',subtitle:norm||atk?'Allowed':'Waiting for action'},
  {id:'payroll',order:4,icon:'bigquery',category:tCat,title:'Payroll table (HR)',subtitle:hrDanger?'EXPOSED!':hrBlocked?'IAM 403 BLOCKED':(broad?'Open if compromised':'Protected by IAM')},
  {id:'proj-iam',order:5,icon:'ms-vpn-key',category:iCat,title:'Project IAM & billing',subtitle:hrDanger?'EXPOSED!':hrBlocked?'IAM 403 BLOCKED':(broad?'Open if compromised':'Protected by IAM')}
 ];
 const transversalPlane=[
  {id:'gate',order:6,plane:'security',icon:'ms-shield-lock',category:hrDanger?'alert':'security',title:'IAM security gate',subtitle:broad?'Permits whole project':'Checks resource bindings'}
 ];
 const edges=[
  {id:'se1',from:'loader',to:'sales-bkt',plane:'data',verb:'Reads'},
  {id:'se2',from:'loader',to:'sales-bq',plane:'data',verb:'Writes'},
  {id:'se3',from:'loader',to:'payroll',plane:hrDanger?'data':'control',style:hrDanger?undefined:'dashed',danger:hrDanger,verb:hrDanger?'Exposes':hrBlocked?'403 Blocked':(broad?'Unrestricted':'Denied')},
  {id:'se4',from:'loader',to:'proj-iam',plane:hrDanger?'data':'control',style:hrDanger?undefined:'dashed',danger:hrDanger,verb:hrDanger?'Exposes':hrBlocked?'403 Blocked':(broad?'Unrestricted':'Denied')},
  {id:'se5',from:'gate',to:'payroll',plane:'control',style:'dashed',danger:hrDanger,verb:broad?'Permits all':'Enforces 403'}
 ];
 const details={
  loader:{summary:'The nightly script runs under its assigned identity.',examTip:'Always give automated pipelines their own dedicated service account.'},
  'sales-bkt':{summary:'Input CSV landing bucket needed by this pipeline.'},
  'sales-bq':{summary:'Target dataset receiving curated sales tables.'},
  payroll:{summary:'Sensitive HR data in the same project.',examTip:broad?'Project Owner opens HR tables to any script bug.':'Without dataset-level IAM grant, IAM blocks access with 403.'},
  'proj-iam':{summary:'Project-level permission policies and billing links.'},
  gate:{summary:'IAM checks identity, role and exact resource before every API call.'}
 };
 return {id:'sim-least-privilege',archetype:'decision-tree',direction:'ttb',title:'Permission blast radius simulator',description:'Shows whether a broken script or leaked key can touch Payroll and Project IAM.',macro:null,dataPlane,transversalPlane,edges,steps:[],details};
}

function pipelineSpec(st){
 const ok=st.mode==='ok'&&st.outcome==='normal',noIam=st.mode==='no-iam'&&st.outcome==='normal',noNet=st.mode==='no-net'&&st.outcome==='normal';
 const dataPlane=[
  {id:'ps',order:1,icon:'pubsub',category:'storage',title:'Pub/Sub',subtitle:'Order source'},
  {id:'df',order:2,icon:'dataflow',category:'compute',title:'Dataflow',subtitle:'Workers'},
  {id:'bq',order:3,icon:'bigquery',category:(noIam||noNet)?'alert':'analytics',title:'BigQuery',subtitle:'Order sink'}
 ];
 const transversalPlane=[
  {id:'cp',order:4,plane:'control',icon:'google-cloud',category:'security',title:'Control plane',subtitle:st.outcome==='idle'?'Waits to submit job':'Job started cleanly'},
  {id:'wiam',order:5,plane:'security',icon:'iam',category:noIam?'alert':'security',title:'Worker IAM role',subtitle:noIam?'IAM 403 missing':'Reads and writes data'},
  {id:'net',order:6,plane:'security',icon:'vpc',category:noNet?'alert':'storage',title:'VPC network route',subtitle:noNet?'NO ROUTE':'Reaches Google APIs'}
 ];
 const edges=[
  {id:'pe1',from:'ps',to:'df',plane:'data',verb:'Ingests'},
  {id:'pe2',from:'df',to:'bq',plane:'data',danger:noIam||noNet,verb:(noIam||noNet)?'Fails write':'Writes'},
  {id:'pe3',from:'cp',to:'df',plane:'control',style:'dashed',verb:'Starts'},
  {id:'pe4',from:'wiam',to:'bq',plane:'control',style:'dashed',danger:noIam,verb:noIam?'403 Denies':'Authorizes'},
  {id:'pe5',from:'net',to:'df',plane:'control',style:'dashed',danger:noNet,verb:noNet?'Blocks':'Routes'}
 ];
 const details={
  ps:{summary:'Incoming order events arrive in a Pub/Sub subscription.'},
  df:{summary:'Dataflow workers process orders and write to BigQuery.'},
  bq:{summary:'Analytical sink dataset requiring both IAM permissions and network reachability.'},
  cp:{summary:'Submitting a job only verifies the submitter identity, not worker resource roles.'},
  wiam:{summary:'The worker service account needs Pub/Sub Subscriber and BigQuery Data Editor.'},
  net:{summary:'Private workers without external IPs need Private Google Access and firewall routes.'}
 };
 return {id:'sim-pipeline-contract',archetype:'pipeline',direction:'ltr',title:'Pipeline route and permissions simulator',description:'Shows control plane job start versus worker IAM and network connectivity.',macro:null,dataPlane,transversalPlane,edges,steps:[],details};
}

function renderBuilding(openByDefault){
 const E=root.FieldDiagramEngine;
 const spec=(root.FIELDNOTES_DATA?.diagrams||[]).find(d=>d.id==='gcp-project-overview')||FALLBACK_OVERVIEW;
 if(E)E.register(spec,()=>E.render(spec));
 const body=E?E.render(spec):`<div class="vs-fallback">${BUILDING_PARTS.map(p=>`<span class="vs-pill">${p.num}. ${esc(p.label)}</span>`).join('')}</div>`;
 return `<details class="details primer-card vs-building-card" ${openByDefault?'open':''}><summary>New to Google Cloud? Explore the interactive Cloud Building (3 min)</summary><div class="vs-building-wrap"><p class="small muted">Click any room, gate or badge below to see how the 8 building blocks work together.</p>${body}</div></details>`;
}

function renderSimulator(lessonId){
 const st=simState[lessonId];
 if(!st)return '';
 const info=simOutcomeInfo(lessonId,st);
 const E=root.FieldDiagramEngine;
 const spec=lessonId==='least-privilege'?leastPrivilegeSpec(st):pipelineSpec(st);
 if(E)E.register(spec,()=>E.render(spec,{hideChips:true,hideToolbar:true}));
 const diagram=E?E.render(spec,{hideChips:true,hideToolbar:true}):`<div class="vs-sim-svg" role="img" aria-label="${esc(spec.title)}"></div>`;
 if(lessonId==='least-privilege'){
  return `<section class="vs-sim" data-sim-id="least-privilege" aria-label="Interactive action simulator"><div class="eyebrow">TRY IT IN ACTION</div><h2>Test what happens when a script breaks or leaks</h2><div class="vs-segmented" role="radiogroup" aria-label="Choose permission setup"><button type="button" class="vs-seg-btn ${st.mode==='broad'?'is-active':''}" role="radio" aria-checked="${st.mode==='broad'}" data-action="vs-sim-mode" data-id="least-privilege" data-mode="broad">Broad role: Project Owner</button><button type="button" class="vs-seg-btn ${st.mode==='narrow'?'is-active':''}" role="radio" aria-checked="${st.mode==='narrow'}" data-action="vs-sim-mode" data-id="least-privilege" data-mode="narrow">Least privilege: Sales SA</button></div>${diagram}<div class="vs-sim-actions"><button type="button" class="button vs-depth" data-action="vs-sim-run" data-id="least-privilege">Run normal nightly load</button><button type="button" class="button primary vs-depth" data-action="vs-sim-attack" data-id="least-privilege">Simulate bug or leaked key</button><button type="button" class="button quiet" data-action="vs-sim-reset" data-id="least-privilege">Reset</button></div><p class="notice ${info.tone} vs-sim-status" role="status" aria-live="polite">${esc(info.text)}</p></section>`;
 }
 return `<section class="vs-sim" data-sim-id="pipeline-contract" aria-label="Interactive action simulator"><div class="eyebrow">TRY IT IN ACTION</div><h2>Test how workers fail when permissions or network break</h2><div class="vs-segmented" role="radiogroup" aria-label="Choose worker configuration"><button type="button" class="vs-seg-btn ${st.mode==='ok'?'is-active':''}" role="radio" aria-checked="${st.mode==='ok'}" data-action="vs-sim-mode" data-id="pipeline-contract" data-mode="ok">Complete contract</button><button type="button" class="vs-seg-btn ${st.mode==='no-iam'?'is-active':''}" role="radio" aria-checked="${st.mode==='no-iam'}" data-action="vs-sim-mode" data-id="pipeline-contract" data-mode="no-iam">Missing worker IAM</button><button type="button" class="vs-seg-btn ${st.mode==='no-net'?'is-active':''}" role="radio" aria-checked="${st.mode==='no-net'}" data-action="vs-sim-mode" data-id="pipeline-contract" data-mode="no-net">Blocked network route</button></div>${diagram}<div class="vs-sim-actions"><button type="button" class="button primary vs-depth" data-action="vs-sim-run" data-id="pipeline-contract">Send order batch</button><button type="button" class="button quiet" data-action="vs-sim-reset" data-id="pipeline-contract">Reset</button></div><p class="notice ${info.tone} vs-sim-status" role="status" aria-live="polite">${esc(info.text)}</p></section>`;
}

function rerenderSimulator(id){
 const host=document.querySelector(`.vs-sim[data-sim-id="${id}"]`);
 if(!host)return;
 const tmp=document.createElement('div');
 tmp.innerHTML=renderSimulator(id);
 host.replaceWith(tmp.firstElementChild);
 root.FieldDiagramEngine?.layoutAll();
}

function onAction(button){
 const a=button.dataset.action,id=button.dataset.id;
 if(a==='vs-sim-mode'&&simState[id]){simState[id]=simNext(simState[id],{type:'mode',value:button.dataset.mode});rerenderSimulator(id);return true;}
 if(a==='vs-sim-run'&&simState[id]){simState[id]=simNext(simState[id],{type:'run'});rerenderSimulator(id);return true;}
 if(a==='vs-sim-attack'&&simState[id]){simState[id]=simNext(simState[id],{type:'attack'});rerenderSimulator(id);return true;}
 if(a==='vs-sim-reset'&&simState[id]){simState[id]=simNext(simState[id],{type:'reset'});rerenderSimulator(id);return true;}
 return false;
}

root.FieldVisualStage={BUILDING_PARTS,simStart,simNext,simOutcomeInfo,leastPrivilegeSpec,pipelineSpec,renderBuilding,renderSimulator,onAction};
})(globalThis);
