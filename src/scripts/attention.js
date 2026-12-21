/* Short, purposeful study: explicit context, one action and visible consequences. */
(function(root){
'use strict';
const FIXTURES={duplicates:[{id:'A',value:10},{id:'B',value:20},{id:'A',value:10},{id:'C',value:30}],quality:[{id:'A',value:10},{id:'B',value:20},{id:'C',value:null},{id:'D',value:-5}]};
function runMission(id,{protected:guard=false,days=7}={}){
 if(id==='duplicates'){
  const seen=new Set(),rows=FIXTURES.duplicates.map(r=>{const repeated=seen.has(r.id);seen.add(r.id);return {...r,included:!guard||!repeated,reason:guard&&repeated?'Repeated business ID':'Counted'};});
  return {rows,baseline:70,result:rows.filter(r=>r.included).reduce((n,r)=>n+r.value,0),count:rows.filter(r=>r.included).length,rejected:rows.filter(r=>!r.included).length,unit:'illustrative amount units'};
 }
 if(id==='quality'){
  const rows=FIXTURES.quality.map(r=>({...r,included:!guard||(Number.isFinite(r.value)&&r.value>0),reason:Number.isFinite(r.value)&&r.value>0?'Meets this fixture’s rule':'Missing or non-positive amount'}));
  return {rows,baseline:4,result:rows.filter(r=>r.included).length,count:rows.filter(r=>r.included).length,rejected:rows.filter(r=>!r.included).length,unit:'published rows'};
 }
 if(id==='scan'){
  const model=root.FieldCore.scanModel(days,'CL');
  return {rows:[],baseline:300,result:guard?model.clustered:300,count:model.days,rejected:0,days:model.days,unit:'GB of logical reads in this toy model'};
 }
 throw new Error('Unknown mission');
}
function pickQuestion(lesson,questions){return questions.find(q=>q.lesson===lesson.id&&q.difficulty==='Foundation')||questions.find(q=>q.lesson===lesson.id)||questions.find(q=>q.objective===lesson.objective&&q.difficulty==='Foundation')||questions.find(q=>q.objective===lesson.objective);}
root.FieldAttentionModel={runMission,pickQuestion,FIXTURES};
root.FieldAttention={create({D,C,e,refs,tag,getState,save,render,highlight}){
 const choices=[
  {id:'duplicates',title:'One order. Two messages.',problem:'A retry repeats a purchase. Will your report count it twice?',why:'A wrong revenue total can trigger a wrong business decision.',lesson:'streaming-semantics',lessonLabel:'Event identity',color:'violet',concept:'Separate a delivered message from a business event.',action:'Use the stable business ID',takeaway:'A repeated message is not automatically a new purchase.',nodes:['Pub/Sub messages','Business-ID rule','BigQuery result']},
  {id:'scan',title:'Small result. Big scan.',problem:'You need one country for seven days. Why read an entire month?',why:'Unnecessary scans can consume time and on-demand query budget.',lesson:'warehouse-economics',lessonLabel:'Query efficiency',color:'amber',concept:'The data returned and the data read are different quantities.',action:'Apply date + country filters',takeaway:'Reduce the work read, then check the real query’s execution and pricing model.',nodes:['30-day dataset','Query-aligned filters','Logical read model']},
  {id:'quality',title:'Green job. Bad data.',problem:'The job succeeded, but two records break the agreed order rule.',why:'A successful job can still publish values that mislead its readers.',lesson:'dataform-quality',lessonLabel:'Quality gates',color:'teal',concept:'Execution success and data correctness are separate checks.',action:'Enable the explicit quality rule',takeaway:'A quality check helps only when it can prevent invalid publication.',nodes:['Raw order records','Validation boundary','Curated output']}
 ];
 let missionState={id:'duplicates',protected:false,days:7};
 const getMission=id=>choices.find(m=>m.id===id)||choices[0];
 function welcome(){
  const state=getState(),next=state.focus?.lessonId?D.lessons.find(l=>l.id===state.focus.lessonId):D.lessons.find(l=>!state.briefed.includes(l.id))||D.lessons[0];
  const domainIcons={1:'security-identity',2:'data-analytics',3:'bigquery',4:'vertex-ai',5:'observability'};
  const activeQuestions=D.questions.filter(q=>q.examRelevance!=='retired'&&!q.duplicateOf).length;
  const blueprintRows=D.domains.map(d=>{
   const dLessons=D.lessons.filter(l=>l.domain===d.id);
   const doneCount=dLessons.filter(l=>state.completed.includes(l.id)).length;
   const firstLesson=dLessons.find(l=>!state.completed.includes(l.id))||dLessons[0];
   return `<a class="blueprint-row" href="#learn/${firstLesson.id}" style="--accent:${d.color}"><span class="bp-num">0${d.id}</span><span class="bp-icon" aria-hidden="true"><img src="assets/icons/gcp/${domainIcons[d.id]||'cloud-storage'}.svg" width="22" height="22" alt=""></span><span class="bp-info"><strong>${e(d.name)}</strong><small>${e(d.subtitle)}</small></span><span class="bp-weight"><span class="bp-weight-head"><span>Exam weight</span><b>${d.weight}%</b></span><span class="bp-bar"><i style="width:${d.weight*4}%"></i></span></span><span class="bp-prog">${doneCount}/${dLessons.length} done</span><span class="bp-arrow" aria-hidden="true">→</span></a>`;
  }).join('');
  return `<section class="editorial-hero"><div class="eyebrow">GOOGLE CLOUD · PROFESSIONAL DATA ENGINEER</div><h1>Master the decisions behind Google Cloud data systems.</h1><p class="lead">An independent bilingual study studio. Learn one architecture decision per step, inspect real tradeoffs and practice current exam scenarios.</p><div class="editorial-hero-foot"><a class="button primary" href="#learn/${next.id}">${state.completed.length?'Continue learning':'Start Domain 01'} →</a><a class="button secondary" href="#missions/duplicates">Try a 2-minute challenge</a><a class="button quiet" href="#focus/${next.id}">${state.focus?'Resume 5-min session':'Start a 5-min session'} →</a>${C.rewardsHtml(state,D.domains,D.lessons,C.localDate(),e,false)}</div></section><section class="blueprint-section" aria-labelledby="blueprint-heading"><div class="blueprint-head"><div><div class="mini-label">OFFICIAL 5-SECTION BLUEPRINT</div><h2 id="blueprint-heading">Follow the exam by domain weight</h2></div><a class="text-link" href="#learn">Browse all ${D.lessons.length} lessons →</a></div><div class="blueprint-list">${blueprintRows}</div></section><section class="mission-section"><div class="section-head"><h2>Test one rule in 2 minutes</h2><a class="text-link" href="#missions">All quick challenges →</a></div><div class="mission-cards">${choices.map((m,i)=>`<a class="mission-card ${m.color}" href="#missions/${m.id}"><span class="mission-number">0${i+1} · <span class="mission-duration">2 MIN</span></span><h3>${e(m.title)}</h3><p>${e(m.problem)}</p><span class="mission-purpose">Why care? ${e(m.why)}</span><strong>Try it →</strong></a>`).join('')}</div></section><div class="home-lower"><section class="panel"><div class="mini-label">A SMALL NEXT STEP</div><h2>${state.focus?'Your session is waiting':'Start a guided short session'}</h2><p>One situation, one rule, one original practice question. Your place is saved when you leave.</p><a class="button" href="#focus/${next.id}">${state.focus?'Resume':'Start'}: ${e(next.title)} →</a></section><section class="panel"><div class="mini-label">YOUR STUDY, AT YOUR PACE</div><h2>${state.completed.length} of ${D.lessons.length} lessons completed</h2><p>${activeQuestions} current-exam questions active in Practice bank, ${D.workshops.length} workshops and bilingual terminology included.</p><a class="text-link" href="#progress">See what to revisit →</a></section></div><details class="details first-context"><summary>What is this page, and what am I learning?</summary><p>This is an independent study workspace for Google Cloud’s Professional Data Engineer certification. Data engineering means making data available, useful, secure and trustworthy for people and applications.</p><dl><dt>Pipeline</dt><dd>A sequence that reads data, changes it and writes a result.</dd><dt>Source / sink</dt><dd>Where the data comes from / where the result goes.</dd><dt>Batch / streaming</dt><dd>A bounded collection of data / a continuing flow of events.</dd><dt>Warehouse</dt><dd>A store designed for analytical questions across many records, such as historical sales totals.</dd></dl><a class="text-link" href="#focus/pipeline-contract">Take the first guided session →</a></details>`;
 }
 function scene(m,result){
  const E=root.FieldDiagramEngine;
  if(E){return `<div class="mission-scene">${E.render(E.fromMission(m,result,missionState.protected),{hideChips:true})}</div>`;}
  return `<div class="mission-scene"><p class="small muted">${e(m.title)}</p></div>`;
 }
 function missionResult(m){
  const r=runMission(m.id,missionState),fixed=missionState.protected;
  const message=m.id==='duplicates'?(fixed?'The repeated A message is excluded by the stated business-ID rule. Three purchases total 60 units.':'The repeated A message is counted again. The reported total is 70 units, while the three business purchases total 60.'):
   m.id==='scan'?(fixed?`The fixed toy model reads ${r.result} GB with ${r.days} selected days and a 10% country share.`:'The model reads the whole 300 GB fixture. A small displayed result does not change that scan.'):
   fixed?'Two records meet the explicit positive-amount rule. Two are kept out of the curated output for controlled review.':'All four records are published even though two break the agreed rule. The job’s success alone is insufficient.';
  return `${scene(m,r)}<div class="result-comparison"><div><span>BEFORE THIS CHANGE</span><strong>${r.baseline}</strong><small>${e(r.unit)}</small></div><span class="result-direction" aria-hidden="true">→</span><div class="current-result"><span>YOUR CURRENT RESULT</span><strong>${r.result}</strong><small>${e(r.unit)}</small></div></div>${m.id==='scan'?`<div class="mission-bars" aria-label="Logical reads: full fixture 300 GB; current result ${r.result} GB"><div><span>Full fixture</span><i style="--scan-width:100%"></i><b>300 GB</b></div><div><span>Your query</span><i style="--scan-width:${Math.max(1,100*r.result/300)}%"></i><b>${r.result} GB</b></div></div>`:`<div class="mission-records" aria-label="Fixture records">${r.rows.map((row,i)=>`<span class="mission-record ${row.included?'included':'excluded'}"><small>${i+1}. ID ${row.id}</small><b>${row.value===null?'missing':row.value}</b><span>${row.included?'Included':m.id==='duplicates'?'Repeated · excluded':'Invalid · held'}</span></span>`).join('')}</div>`}<p class="mission-observation" role="status">${e(message)}</p>`;
 }
 function renderMissions(id){
  const m=getMission(id);
  if(missionState.id!==m.id)missionState={id:m.id,protected:false,days:7};
  return `<a href="#home" class="back-link">← Study home</a><div class="mission-heading"><div><div class="eyebrow">TRY ONE CHANGE · 2 MINUTES</div><h1>${e(m.title)}</h1><p class="lead">${e(m.problem)}</p></div><span class="mission-topic">${e(m.lessonLabel)}</span></div><div class="mission-workspace"><section class="mission-stage"><div class="stage-label"><span>YOUR DATA PLAYGROUND</span><span>SYNTHETIC EXAMPLE</span></div><div id="mission-result">${missionResult(m)}</div><p class="scene-scope">${m.id==='scan'?'A fixed 30-day, 300 GB model; 10 GB/day and 10% country selectivity. Actual BigQuery reads and bills require execution evidence.':'This example applies an explicit local data rule. It does not claim that a Cloud service automatically guarantees the same end-to-end business result.'}</p></section><aside class="mission-instructions"><div class="why-now"><span>WHY THIS MATTERS</span><p>${e(m.why)}</p></div><h2>Change one thing.</h2>${m.id==='quality'?'<p class="mission-rule"><b>Rule for this example:</b> a new order amount must be present, finite and greater than zero.</p>':''}<label class="mission-switch"><input id="mission-protected" type="checkbox" ${missionState.protected?'checked':''}><span>${e(m.action)}</span></label>${m.id==='scan'?`<label class="field mission-days">DAYS SELECTED <span id="mission-day-value">${missionState.days} / 30</span><input id="mission-days" type="range" min="1" max="30" value="${missionState.days}"></label>`:''}<button class="button quiet" data-action="mission-reset">Reset the example</button><div class="keep-one"><span>KEEP ONE IDEA</span><p>${e(m.takeaway)}</p></div><a class="button primary" href="#focus/${m.lesson}">Learn the decision · 5 min →</a><button class="button small" data-action="mission-complete" data-id="${m.id}">${getState().missionCompletions.includes(m.id)?'Challenge explored ✓':'Mark this challenge explored'}</button><a class="text-link" href="#learn/${m.lesson}">Open the full chapter →</a></aside></div><div class="mission-next"><span>TRY ANOTHER QUESTION</span>${choices.filter(x=>x.id!==m.id).map(x=>`<a href="#missions/${x.id}">${e(x.title)} →</a>`).join('')}</div>`;
 }
 function focusState(lesson){
  const state=getState(),q=pickQuestion(lesson,D.questions);
  if(state.focus?.lessonId!==lesson.id){state.focus={lessonId:lesson.id,questionId:q?.id||null,step:0,selected:[],checked:false};save();}
  return {state,f:state.focus,q};
 }
 function renderFocus(id){
  const lesson=D.lessons.find(l=>l.id===id)||D.lessons.find(l=>l.id==='pipeline-contract');
  if(!lesson.briefing)return '<h1>This short session could not load.</h1>';
  const {state,f,q}=focusState(lesson),b=lesson.briefing,correct=q&&C.equalAnswers(f.selected,q.answer),finished=state.briefed.includes(lesson.id),next=D.lessons.find(l=>l.id!==lesson.id&&!state.briefed.includes(l.id))||D.lessons[0];
  const steps=['The problem','One rule','Try a decision','Keep one idea'];
  let body='';
  if(f.step===0)body=`<div class="focus-step-label">01 / THE PROBLEM</div><h2>Picture this situation.</h2><p class="focus-context" data-english>${e(b.context)}</p><div class="why-now"><span>WHY THIS MATTERS</span><p data-english>${e(b.whyItMatters)}</p></div><p class="focus-promise"><b>In this short session:</b> <span data-no-translate>${e(b.takeaway)}</span></p>`;
  if(f.step===1)body=`<div class="focus-step-label">02 / ONE RULE</div><h2 data-no-translate>${e(lesson.sections[0].title)}</h2><p class="focus-context" data-english>${e(lesson.sections[0].body)}</p><div class="keep-one"><span>THE DECISION TO REMEMBER</span><p data-english>${e(b.takeaway)}</p></div><details class="details"><summary>Explain one level deeper</summary><p data-english>${e(lesson.sections[1].body)}</p></details>`;
  if(f.step===2)body=q?`<div class="focus-step-label">03 / TRY A DECISION</div><h2>What would you choose?</h2><p class="focus-question" data-english>${e(q.text)}</p><fieldset class="focus-choices"><legend>Select ${q.required===1?'one option':q.required+' options'}.</legend>${q.choices.map(c=>`<label class="focus-choice ${f.selected.includes(c.letter)?'selected':''}"><input type="${q.required===1?'radio':'checkbox'}" name="focus-answer" value="${c.letter}" ${f.selected.includes(c.letter)?'checked':''} ${f.checked?'disabled':''}><span><b>${c.letter}.</b> ${e(c.text)}</span></label>`).join('')}</fieldset>${f.checked?`<div class="focus-feedback ${correct?'fits':'revisit'}" role="status"><h3>${correct?'Your reasoning fits.':'Keep the requirement in view.'}</h3><p data-english>${e(q.explanation)}</p><details><summary>Why the other options differ</summary>${q.choices.map(c=>`<p data-no-translate><b>${c.letter}${q.answer.includes(c.letter)?' · Answer':''}.</b> ${e(c.why)}</p>`).join('')}</details></div>`:`<button class="button primary" data-action="focus-check" ${f.selected.length!==q.required?'disabled':''}>Check this decision</button>`}`:`<div class="focus-step-label">03 / RECALL IT</div><h2>Explain the decision out loud.</h2><p class="focus-context" data-no-translate>${e(lesson.exercise.prompt)}</p><details><summary>Compare your reasoning</summary><p data-no-translate>${e(lesson.exercise.answer)}</p></details>`;
  if(f.step===3)body=`<div class="focus-step-label">04 / KEEP ONE IDEA</div><h2>${finished?'A short session, saved.':'You have a useful next decision.'}</h2><div class="takeaway-card"><span>YOUR TAKEAWAY</span><p data-english>${e(b.takeaway)}</p></div><p><b>Where it matters:</b> <span data-no-translate>${e(b.whyItMatters)}</span></p>${finished?'<p class="saved-session" role="status">Short session completed ✓ · The full chapter remains a separate study item.</p>':'<button class="button primary" data-action="focus-save">Save this short session ✓</button>'}<details class="details"><summary>Check the primary references</summary>${refs(lesson.references)}</details>${finished?`<a class="button primary" href="#focus/${next.id}">Another short session →</a>`:''}`;
  return `<section class="focus-shell"><div class="focus-top"><a href="#home">← Leave session · your place is saved</a><span>${b.minutes} MIN · NO COUNTDOWN</span></div><h1 data-no-translate>${e(lesson.title)}</h1><ol class="focus-steps" aria-label="Short session progress">${steps.map((s,i)=>`<li class="${i===f.step?'current':i<f.step?'done':''}" ${i===f.step?'aria-current="step"':''}><b>${i<f.step?'✓':i+1}</b><span>${s}</span></li>`).join('')}</ol><article class="focus-card">${body}</article><div class="focus-pagination"><button class="button quiet" data-action="focus-back" ${f.step===0?'disabled':''}>← Back</button><span>Step ${f.step+1} of 4</span>${f.step<3?`<button class="button primary" data-action="focus-next" ${f.step===2&&q&&!f.checked?'disabled':''}>${f.step===0?'See the rule':f.step===1?'Try one decision':'Keep the idea'} →</button>`:`<a class="button" href="#learn/${lesson.id}">Read the full chapter →</a>`}</div><p class="focus-footnote">Original learning guidance. Short sessions build understanding; they do not replace the full lesson or a Cloud lab.</p></section>`;
 }
 function briefingPanel(l){return l.briefing?`<section class="chapter-brief"><div><span class="mini-label">REAL SITUATION · WHY THIS MATTERS</span><p data-english>${e(l.briefing.context)}</p><p class="muted" data-english>${e(l.briefing.whyItMatters)}</p><strong data-english>${e(l.briefing.takeaway)}</strong></div><a class="button small" href="#focus/${l.id}">Guided 4-step mode (5 min) →</a></section>`:'';}
 function onAction(button){
  const action=button.dataset.action,state=getState(),f=state.focus;
  if(action==='mission-reset'){missionState={...missionState,protected:false,days:7};render(false);return true;}
  if(action==='mission-complete'){if(!state.missionCompletions.includes(button.dataset.id))state.missionCompletions.push(button.dataset.id);state.streak=C.touchStreak(state,C.localDate()).streak;save();render(false);return true;}
  if(action.startsWith('focus-')&&f){
   const l=D.lessons.find(l=>l.id===f.lessonId),q=pickQuestion(l,D.questions);
   if(action==='focus-next'&&f.step<3&&!(f.step===2&&q&&!f.checked))f.step++;
   if(action==='focus-back')f.step=Math.max(0,f.step-1);
   if(action==='focus-check'&&q&&!f.checked&&f.selected.length===q.required){
    f.checked=true;state.streak=C.touchStreak(state,C.localDate()).streak;state.attempts.push({id:q.id,selected:[...f.selected],correct:C.equalAnswers(f.selected,q.answer),verified:q.gradable===true,at:Date.now()});state.attempts=state.attempts.slice(-2000);
   }
   if(action==='focus-save'&&f.step===3&&!state.briefed.includes(l.id))state.briefed.push(l.id);
   save();render(false);return true;
  }
  return false;
 }
 function updateMission(){const m=getMission(missionState.id);document.querySelector('#mission-result').innerHTML=missionResult(m);document.querySelector('#mission-day-value')?.replaceChildren(document.createTextNode(missionState.days+' / 30'));}
 function onChange(target){
  if(target.id==='mission-protected'){missionState.protected=target.checked;updateMission();return true;}
  if(target.matches('input[name=focus-answer]')){
   const f=getState().focus;if(!f||f.checked)return true;
   f.selected=[...document.querySelectorAll('input[name=focus-answer]:checked')].map(el=>el.value);save();
   const l=D.lessons.find(l=>l.id===f.lessonId),q=pickQuestion(l,D.questions);document.querySelector('[data-action=focus-check]').disabled=f.selected.length!==q.required;
   for(const input of document.querySelectorAll('input[name=focus-answer]'))input.closest('label').classList.toggle('selected',input.checked);
   return true;
  }
  return false;
 }
 function onInput(target){if(target.id!=='mission-days')return false;missionState.days=Number(target.value);updateMission();return true;}
 return {welcome,renderMissions,renderFocus,briefingPanel,onAction,onChange,onInput};
}};
})(globalThis);
